import { PMTiles, type Source } from 'pmtiles';
import { describe, expect, test } from 'vitest';
import { createPmtiles, type Tile } from './createPmtiles';
import type { Bounds } from './tileGrid';

const bounds: Bounds = [12.478, 55.799, 12.527, 55.811];
const createTile = (z: number, x: number, y: number): Tile => ({
	z,
	x,
	y,
	data: new Blob([`${z}/${x}/${y}`], { type: 'image/webp' })
});

// Reads the file with the same library as the website.
const open = (file: Blob) => {
	const source: Source = {
		getKey: () => 'test',
		getBytes: async (offset, length) => ({ data: await file.slice(offset, offset + length).arrayBuffer() })
	};
	return new PMTiles(source);
};
const read = async (archive: PMTiles, z: number, x: number, y: number) => {
	const tile = await archive.getZxy(z, x, y);
	return tile && new TextDecoder().decode(tile.data);
};

describe('createPmtiles', () => {
	test('tiles can be read again, whatever order they are added in', async () => {
		const archive = open(createPmtiles([createTile(13, 4381, 2551), createTile(12, 2190, 1275)], bounds, 12, 13));

		expect(await read(archive, 12, 2190, 1275)).toBe('12/2190/1275');
		expect(await read(archive, 13, 4381, 2551)).toBe('13/4381/2551');
		expect(await read(archive, 13, 4380, 2551)).toBeUndefined();
		expect(await archive.getHeader()).toMatchObject({
			minZoom: 12,
			maxZoom: 13,
			tileType: 4,
			minLon: 12.478,
			maxLat: 55.811
		});
	});

	test('tiles of large maps can be read', async () => {
		const tiles = Array.from({ length: 10_000 }, (_, i) =>
			createTile(18, 140_000 + (i % 100), 81_000 + Math.floor(i / 100))
		);
		const archive = open(createPmtiles(tiles, bounds, 18, 18));

		for (const { x, y } of [tiles[0], tiles[4321], tiles[9999]]) {
			expect(await read(archive, 18, x, y)).toBe(`18/${x}/${y}`);
		}
		expect(await read(archive, 18, 139_999, 81_000)).toBeUndefined();
	});
});
