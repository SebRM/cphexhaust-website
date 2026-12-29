import type { Box, LayoutElement, PolygonElement } from '#lib/types/layouts.js';
import { roundPosition } from '#lib/functions/maps/position.ts';
import { createPageProjection, type MapView } from './pageProjection.ts';

export type XY = [x: number, y: number];

/** The corners of a polygon in mm on the page. */
export const getPagePoints = ({ points }: Pick<PolygonElement, 'points'>, view: MapView): XY[] => {
	const { toPage } = createPageProjection(view);
	return points.map(({ lng, lat }) => toPage([lng, lat]));
};

/** The opposite of getPagePoints. */
export const getMapPoints = (points: XY[], view: MapView): PolygonElement['points'] => {
	const { fromPage } = createPageProjection(view);
	return points.map((point) => {
		const [lng, lat] = roundPosition(fromPage(point));
		return { lng, lat };
	});
};

export const movePoints = (points: XY[], dx: number, dy: number) => points.map(([x, y]): XY => [x + dx, y + dy]);

/** The smallest box around the points. */
export const getBox = (points: XY[]): Box => {
	const [xs, ys] = [points.map(([x]) => x), points.map(([, y]) => y)];
	const [x, y] = [Math.min(...xs), Math.min(...ys)];
	return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
};

/** The place of any element on the page in mm. */
export const getElementBox = (element: LayoutElement, view: MapView): Box =>
	element.type === 'polygon' ? getBox(getPagePoints(element, view)) : element;
