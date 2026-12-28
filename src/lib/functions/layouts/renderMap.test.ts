import { expect, test } from 'vitest';
import type { Source } from '#lib/types/maps.js';
import { getTileZoom } from './renderMap';

const source: Source = { type: 'raster', tiles: [], tileSize: 256, minzoom: 12, maxzoom: 18 };
const METRES_PER_WORLD = 22_525_000; // At the latitude of Geel Skov
const printed = 10 * (25.4 / 300); // Metres per pixel at 1:10 000 and 300 dpi

test('uses tiles with enough detail for printing', () => {
	expect(getTileZoom(METRES_PER_WORLD, printed, 512, source)).toBe(16);
	expect(getTileZoom(METRES_PER_WORLD, printed, 256, source)).toBe(17);
});

test('only uses zoom levels that the map has', () => {
	expect(getTileZoom(METRES_PER_WORLD, printed / 50, 256, source)).toBe(18);
	expect(getTileZoom(METRES_PER_WORLD, printed * 1000, 256, source)).toBe(12);
});
