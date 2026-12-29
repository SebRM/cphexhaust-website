import { expect, test } from 'vitest';
import type { PolygonElement } from '#lib/types/layouts.js';
import { getElementBox, getMapPoints, getPagePoints, type XY } from './polygon';

const view = { pageSize: 'a4-landscape', scale: 10_000, center: [12.5, 55.8] } as const;
const corners: XY[] = [[10, 20], [60, 25], [30, 80]]; // prettier-ignore

const createPolygon = (points: XY[]): PolygonElement => ({
	id: 'a',
	type: 'polygon',
	color: '#ffffff',
	points: getMapPoints(points, { ...view, center: [...view.center] })
});

test('the corners stay where they were placed on the page', () => {
	const points = getPagePoints(createPolygon(corners), { ...view, center: [...view.center] });
	points.forEach(([x, y], i) => {
		expect(Math.abs(x - corners[i][0])).toBeLessThan(0.02);
		expect(Math.abs(y - corners[i][1])).toBeLessThan(0.02);
	});
});

test('a polygon follows the map when the scale is changed', () => {
	const polygon = createPolygon(corners);
	const box = getElementBox(polygon, { ...view, center: [...view.center], scale: 5000 });
	expect(box.width).toBeCloseTo(100, 1);
	expect(box.height).toBeCloseTo(120, 1);
	expect(box.x).toBeCloseTo(148.5 - (148.5 - 10) * 2, 1); // Measured from the middle of the page
});
