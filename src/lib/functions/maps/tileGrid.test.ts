import { describe, expect, test } from 'vitest';
import { countTiles, fromTile, getTileBlocks, isValidBounds, toTile, type Bounds } from './tileGrid';

const bounds: Bounds = [12.478, 55.799, 12.527, 55.811];

test('positions are converted to tiles and back', () => {
	const [x, y] = toTile(12.5, 55.8, 15);
	expect([Math.floor(x), Math.floor(y)]).toEqual([17521, 10236]);
	const [lng, lat] = fromTile(x, y, 15);
	expect(lng).toBeCloseTo(12.5, 9);
	expect(lat).toBeCloseTo(55.8, 9);
});

describe('getTileBlocks', () => {
	test('every tile of the area is included exactly once', () => {
		const blocks = getTileBlocks(bounds, 12, 17);
		const tiles = blocks.flatMap(({ z, x, y, columns, rows }) =>
			Array.from({ length: columns * rows }, (_, i) => `${z}/${x + (i % columns)}/${y + Math.floor(i / columns)}`)
		);
		expect(new Set(tiles).size).toBe(tiles.length);
		expect(countTiles(blocks)).toBe(tiles.length);

		for (const [lng, lat] of [
			[12.4781, 55.8109],
			[12.5269, 55.7991],
			[12.5, 55.805]
		]) {
			expect(tiles).toContain(`17/${toTile(lng, lat, 17).map(Math.floor).join('/')}`);
		}
	});
});

test.each([
	[bounds, true],
	[[12.527, 55.799, 12.478, 55.811], false],
	[[12.478, 55.799, 12.527], false],
	[[12.478, 55.799, 12.527, NaN], false],
	[[0, 0, 500, 10], false],
	[undefined, false]
])('isValidBounds(%j) is %s', (value, expected) => {
	expect(isValidBounds(value)).toBe(expected);
});
