import type { Position } from 'geojson';
import type { Layout, LayoutElement, MapLabel, TextStyle } from '#lib/types/layouts.js';
import type { Point } from '#lib/types/points.js';
import { getDirectionArrows } from '#lib/components/public/blocks/Ruteviser/getDirectionArrows.ts';
import { getFileLink } from '#lib/functions/files.ts';
import { directionArrow, getArrowPolygons } from '#lib/objects/directionArrow.ts';
import { getLegend, pointIcons, type PointIcon } from '#lib/objects/pointIcons.ts';
import { createPageProjection, getScale } from './pageProjection.ts';
import { getPagePoints, type XY } from './polygon.ts';

export type FontName = `${TextStyle['font']}-${'regular' | 'bold'}`;

/** What is drawn on the page on top of the map, in mm. Both the preview and the PDF draw these, so they are alike. */
export type Shape =
	| { type: 'rect'; x: number; y: number; width: number; height: number; color: string; edge?: Edge }
	| { type: 'line'; points: XY[]; color: string; width: number; opacity: number }
	| { type: 'polygon'; points: XY[]; color: string; edge?: Edge }
	| { type: 'image'; x: number; y: number; width: number; height: number; address: string } // Keeps its proportions
	| { type: 'text'; x: number; y: number; text: string; align: Align; font: FontName; size: number; color: string };

type Align = 'left' | 'center' | 'right';
interface Edge {
	color: string;
	width: number;
}

export interface PageContent {
	name: string;
	edition?: string; // The name
	distance?: number; // Metres
	elevation?: number; // Metres
	track: Position[];
	points: Point[];
	labels: MapLabel[];
}

const MM_PER_POINT = 25.4 / 72;
const LINE_HEIGHT = 1.2;
const BASELINE = 0.95; // From the top of a line to the bottom of its letters. Both are in proportion to the text size.

const ICON_SIZE = 4.6;
const MM_PER_PIXEL = 0.2; // Of the direction arrows, which are designed for screens
const LABEL_STYLE = { font: 'barlow-bold', size: 3.6, color: '#ff6600' } as const;
const LABEL_HEIGHT = 5;

const da = (value: number, decimals = 0) =>
	value.toLocaleString('da-DK', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

/** Placeholders that can be used in texts, and what they are replaced with. */
export const placeholders: Record<string, (content: PageContent, layout: Layout) => string> = {
	navn: ({ name }) => name ?? '',
	udgave: ({ edition }) => edition ?? '',
	længde: ({ distance }) => (distance === undefined ? '' : `${da(distance / 1000, 1)} km`),
	stigning: ({ elevation }) => (elevation === undefined ? '' : `${da(elevation)} m`),
	målestok: (_, layout) => `1:${String(getScale(layout)).replace(/\B(?=(\d{3})+$)/g, ' ')}`
};

const fillPlaceholders = (text: string, content: PageContent, layout: Layout) =>
	text.replace(
		/\{([^{}]+)\}/g,
		(original, name) => placeholders[name.trim().toLowerCase()]?.(content, layout) ?? original
	);

const getFont = ({ font, bold }: TextStyle): FontName => `${font}-${bold ? 'bold' : 'regular'}`;

/** The width of a label is estimated, since texts can't be measured in the same way everywhere. */
export const getLabelWidth = (text: string) => Math.max(text.length, 1) * LABEL_STYLE.size * 0.54 + 2;
export { LABEL_HEIGHT };

const composeElement = (element: LayoutElement, content: PageContent, layout: Layout): Shape[] => {
	if (element.type === 'polygon') {
		return [{ type: 'polygon', points: getPagePoints(element, layout), color: element.color }];
	}

	// Fields are empty while the user is typing.
	const [x, y, width, height] = [element.x, element.y, element.width, element.height].map((value) => value || 0);

	if (element.type === 'box') return [{ type: 'rect', x, y, width, height, color: element.color }];
	if (element.type === 'image') {
		return element.file.address ? [{ type: 'image', x, y, width, height, address: getFileLink(element.file) }] : [];
	}

	const size = (element.size || 1) * MM_PER_POINT;
	const style = { font: getFont(element), size, color: element.color };

	if (element.type === 'text') {
		const anchor = { left: x, center: x + width / 2, right: x + width }[element.align];
		return fillPlaceholders(element.text ?? '', content, layout)
			.split('\n')
			.map((text, i) => ({
				type: 'text',
				x: anchor,
				y: y + size * (i * LINE_HEIGHT + BASELINE),
				text,
				align: element.align,
				...style
			}));
	}

	// The legend continues in another column when the first one is full.
	const icons = getLegend(content.points);
	const rowHeight = size * 1.65;
	const rows = Math.max(Math.floor((height + 0.01) / rowHeight), 1);
	const columnWidth = width / Math.ceil(icons.length / rows);
	const iconSize = size * 1.3;
	return icons.flatMap((icon, i): Shape[] => {
		const left = x + Math.floor(i / rows) * columnWidth;
		const top = y + (i % rows) * rowHeight;
		return [
			{ type: 'image', x: left, y: top, width: iconSize, height: iconSize, address: pointIcons[icon] },
			{ type: 'text', x: left + iconSize + size * 0.6, y: top + size, text: icon, align: 'left', ...style }
		];
	});
};

const composeRoute = (content: PageContent, layout: Layout): Shape[] => {
	const { track } = content;
	const { toPage, metresPerWorld } = createPageProjection(layout);
	if (track.length < 2) return [];

	const line = track.map(toPage);
	const places: { icon: PointIcon; position: XY }[] = [
		...content.points.map(({ properties, geometry }) => ({
			icon: properties.type as PointIcon,
			position: toPage(geometry.coordinates)
		})),
		{ icon: 'Start', position: line[0] },
		{ icon: 'Mål', position: line.at(-1)! }
	];

	// The arrows are chosen for a zoom level on screens, where the world is 512 pixels wide at zoom 0.
	const metresPerPixel = (MM_PER_PIXEL * getScale(layout)) / 1000;
	const zoom = Math.log2(metresPerWorld / 512 / metresPerPixel);
	const isFree = ([x, y]: XY) =>
		places.every(({ position }) => Math.hypot(position[0] - x, position[1] - y) > ICON_SIZE * 0.75);

	const arrows = getDirectionArrows(track)
		.filter(({ properties }) => properties.minZoom <= zoom)
		.map(({ properties, geometry }) => ({ ...properties, position: toPage(geometry.coordinates) }))
		.filter(({ position }) => isFree(position))
		.flatMap(({ bearing, bothWays, position }) => {
			const [cos, sin] = [Math.cos((bearing * Math.PI) / 180), Math.sin((bearing * Math.PI) / 180)];
			return getArrowPolygons(bothWays).map((polygon): Shape => ({
				type: 'polygon',
				points: polygon.map(([x, y]) => [
					position[0] + (x * cos - y * sin) * MM_PER_PIXEL,
					position[1] + (x * sin + y * cos) * MM_PER_PIXEL
				]),
				color: directionArrow.color,
				edge: { color: directionArrow.edgeColor, width: directionArrow.edgeWidth * MM_PER_PIXEL }
			}));
		});

	return [
		// The map can be seen through the route, and a white edge makes the route stand out.
		{ type: 'line', points: line, color: '#ffffff', width: 1.7, opacity: 0.55 },
		{ type: 'line', points: line, color: '#ff0000', width: 1.1, opacity: 0.75 },
		...arrows,
		...places
			.filter(({ icon }) => icon in pointIcons)
			.map(({ icon, position: [x, y] }): Shape => ({
				type: 'image',
				x: x - ICON_SIZE / 2,
				y: y - ICON_SIZE / 2,
				width: ICON_SIZE,
				height: ICON_SIZE,
				address: pointIcons[icon]
			}))
	];
};

const composeLabels = ({ labels }: PageContent, layout: Layout): Shape[] => {
	const { toPage } = createPageProjection(layout);
	return labels
		.filter(({ text }) => text.trim())
		.flatMap(({ text, lng, lat }): Shape[] => {
			const [x, y] = toPage([lng, lat]);
			const width = getLabelWidth(text);
			return [
				{
					type: 'rect',
					x: x - width / 2,
					y: y - LABEL_HEIGHT / 2,
					width,
					height: LABEL_HEIGHT,
					color: '#ffffff',
					edge: { color: LABEL_STYLE.color, width: 0.5 }
				},
				{ type: 'text', x, y: y + LABEL_STYLE.size * 0.35, text, align: 'center', ...LABEL_STYLE }
			];
		});
};

/** Turns a layout and a route into simple shapes. Later shapes are on top of earlier ones. */
export const composePage = (layout: Layout, content: PageContent): Shape[] => [
	...composeRoute(content, layout),
	...composeLabels(content, layout),
	...layout.elements.flatMap((element) => composeElement(element, content, layout))
];
