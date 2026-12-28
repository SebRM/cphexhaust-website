import { expect, test } from 'vitest';
import type { PageSize } from '#lib/types/layouts.js';
import { createPageProjection, getScale, isOutsidePage, pageSizes } from './pageProjection';

const center: [number, number] = [12.5025, 55.805];
const KM_NORTH = 1 / 111.195; // Degrees of latitude

test.each(Object.keys(pageSizes) as PageSize[])('1 km is 100 mm at 1:10 000 on %s', (pageSize) => {
	const { toPage } = createPageProjection({ pageSize, scale: 10_000, center });
	const { width, height } = pageSizes[pageSize];

	const [x, y] = toPage(center);
	expect([x, y]).toEqual([width / 2, height / 2]);

	const north = toPage([center[0], center[1] + KM_NORTH / 2]);
	const south = toPage([center[0], center[1] - KM_NORTH / 2]);
	expect(Math.abs(south[1] - north[1] - 100)).toBeLessThan(0.3);

	const kmEast = KM_NORTH / Math.cos((center[1] * Math.PI) / 180);
	expect(Math.abs(toPage([center[0] + kmEast, center[1]])[0] - x - 100)).toBeLessThan(0.3);
});

test('mm are converted back to the same position', () => {
	const { toPage, fromPage } = createPageProjection({ pageSize: 'a4-portrait', scale: 7500, center });
	const [lng, lat] = fromPage(toPage([12.48, 55.81]));
	expect(lng).toBeCloseTo(12.48, 9);
	expect(lat).toBeCloseTo(55.81, 9);
});

test('an unfinished scale is ignored', () => {
	for (const scale of [0, 1, NaN, null, undefined] as number[]) expect(getScale({ scale })).toBe(10_000);
	expect(getScale({ scale: 15_000 })).toBe(15_000);
});

test('finds elements that a smaller page has no room for', () => {
	const box = { x: 220, y: 10, width: 50, height: 20 };
	expect(isOutsidePage(box, 'a4-landscape')).toBe(false);
	expect(isOutsidePage(box, 'a4-portrait')).toBe(true);
	expect(isOutsidePage({ ...box, x: 200 }, 'a4-portrait')).toBe(false); // Partly on the page
});
