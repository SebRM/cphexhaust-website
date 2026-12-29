import { expect, test } from 'vitest';
import type { Layout, LayoutElement, LegendElement, TextElement } from '#lib/types/layouts.js';
import type { Point } from '#lib/types/points.js';
import { composePage, type PageContent, type Shape } from './composePage';

const createLayout = (...elements: LayoutElement[]): Layout => ({
	name: 'Test',
	pageSize: 'a4-landscape',
	scale: 10_000,
	center: [12.5, 55.8],
	elements
});
const content: PageContent = {
	name: '21 km',
	edition: '2026',
	distance: 21_069,
	elevation: 670.6,
	track: [
		[12.49, 55.8],
		[12.51, 55.8]
	],
	points: [],
	labels: []
};
const text: TextElement = {
	id: 'a',
	type: 'text',
	x: 10,
	y: 20,
	width: 100,
	height: 20,
	text: '',
	align: 'left',
	font: 'barlow',
	bold: true,
	size: 72,
	color: '#000000'
};
const createPoint = (type: string, lng = 12.5): Point =>
	({
		type: 'Feature',
		properties: { name: type, type },
		geometry: { type: 'Point', coordinates: [lng, 55.8] }
	}) as Point;
const getTexts = (shapes: Shape[]) => shapes.flatMap((shape) => (shape.type === 'text' ? [shape.text] : []));

test('placeholders in texts are replaced', () => {
	const element = { ...text, text: 'RUTEKORT {udgave}\n{navn}: {længde}, {Stigning}, {målestok} {ukendt}' };
	expect(getTexts(composePage(createLayout(element), content))).toEqual([
		'RUTEKORT 2026',
		'21 km: 21,1 km, 671 m, 1:10 000 {ukendt}'
	]);
});

test('placeholders are empty for a route that has not been calculated', () => {
	const uncalculated = { ...content, edition: undefined, distance: undefined, elevation: undefined, track: [] };
	expect(composePage(createLayout({ ...text, text: '{udgave}{længde}{stigning}' }), uncalculated)).toMatchObject([
		{ type: 'text', text: '' }
	]);
});

test.each([
	['left', 10],
	['center', 60],
	['right', 110]
] as const)('text can be aligned to the %s', (align, x) => {
	const shape = composePage(createLayout({ ...text, text: 'x', align }), content).at(-1);
	expect(shape).toMatchObject({ x, align, font: 'barlow-bold', size: 25.4 });
});

test('the route is drawn in the right place with start and finish', () => {
	const shapes = composePage(createLayout(), content);
	const line = shapes.find((shape) => shape.type === 'line')!;

	expect(line.points[0][1]).toBeCloseTo(105); // The middle of the page
	expect(line.points[1][0] - line.points[0][0]).toBeCloseTo(125.1, 0); // 1251 metres
	const images = shapes.filter((shape) => shape.type === 'image');
	expect(images.map(({ address }) => address)).toEqual(['/point-icons/s.png', '/point-icons/m.png']);
	expect(images[0].x + images[0].width / 2).toBeCloseTo(line.points[0][0]);
	expect(shapes.some((shape) => shape.type === 'polygon')).toBe(true); // Direction arrows
});

test('all colours are written with six digits, which the PDF needs', () => {
	const colors = JSON.stringify(composePage(createLayout(), content)).match(/"color":"[^"]*"/g)!;
	expect(colors.length).toBeGreaterThan(4);
	for (const color of colors) expect(color).toMatch(/"#[0-9a-f]{6}"$/);
});

test('the legend only explains what is on the map, and continues in another column', () => {
	const legend: LegendElement = { ...text, type: 'legend', size: 10, width: 80, height: 12 };
	const points = [createPoint('Væskepost'), createPoint('Væskepost', 12.505), createPoint('Parkering')];
	const shapes = composePage(createLayout(legend), { ...content, points });

	expect(getTexts(shapes)).toEqual(['Parkering', 'Væskepost', 'Start', 'Mål']);
	const [first, second, third] = shapes.filter((shape) => shape.type === 'text');
	expect(second).toMatchObject({ x: first.x });
	expect(third.x - first.x).toBeCloseTo(40);
	expect(third.y).toBe(first.y);
});

test('labels follow their place on the map, and empty ones are not shown', () => {
	const labels = [
		{ text: '2 RUNDER', lng: 12.5, lat: 55.8 },
		{ text: ' ', lng: 12.5, lat: 55.8 }
	];
	const shapes = composePage(createLayout(), { ...content, labels });
	expect(getTexts(shapes)).toEqual(['2 RUNDER']);
	expect(shapes.at(-1)).toMatchObject({ x: 148.5, align: 'center' });
});

test('elements cover the map, and later ones cover earlier ones', () => {
	const box = { id: 'b', type: 'box', x: 0, y: 0, width: 297, height: 60, color: '#ffffff' } as const;
	const shapes = composePage(createLayout(box, { ...text, text: 'x' }), {
		...content,
		labels: [{ text: '2 RUNDER', lng: 12.5, lat: 55.8 }]
	});
	expect(shapes.slice(-3)).toMatchObject([{ text: '2 RUNDER' }, { type: 'rect', height: 60 }, { text: 'x' }]);
});

test('a polygon covers the same place on the map when the map is moved on the page', () => {
	const points = [12.5, 12.51, 12.505].map((lng, i) => ({ lng, lat: 55.8 + i / 1000 }));
	const layout = createLayout({ id: 'p', type: 'polygon', color: '#ffffff', points });
	const getPolygon = (layout: Layout) =>
		composePage(layout, { ...content, track: [] })[0] as Shape & { points: number[][] };

	const [first] = getPolygon(layout).points;
	expect(first[0]).toBeCloseTo(148.5); // The middle of the page
	const [moved] = getPolygon({ ...layout, center: [12.49, 55.8] }).points;
	expect(moved[0] - first[0]).toBeCloseTo(62.6, 0); // 626 metres
	expect(moved[1]).toBeCloseTo(first[1]);
});

test('empty fields and images without a file do not break the page', () => {
	const box = { id: 'b', type: 'box', x: null, y: 5, width: undefined, height: 60, color: '#ffffff' };
	const image = { ...box, type: 'image', file: { filename: '', address: '', type: '', size: 0 } };
	expect(composePage(createLayout(box as any, image as any), { ...content, track: [] })).toEqual([
		{ type: 'rect', x: 0, y: 5, width: 0, height: 60, color: '#ffffff' }
	]);
});
