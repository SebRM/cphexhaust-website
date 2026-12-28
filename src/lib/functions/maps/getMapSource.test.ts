import { expect, test } from 'vitest';
import type { Source } from '#lib/types/maps.js';
import { getMapSource } from './getMapSource';

const source: Source = { type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 18 };

test('the address of the tile server is used when there is no file', () => {
	expect(getMapSource({ source })).toEqual(source);
	// This is how a file is saved after it has been removed.
	expect(getMapSource({ source, tileFile: { filename: '', address: '', type: '', size: 0 } })).toEqual(source);
});

test('an uploaded file is used instead of the tile server', () => {
	const tileFile = { filename: 'kort å.pmtiles', address: 'uploads/maps/kort å-abc123.pmtiles', type: '', size: 1 };
	expect(getMapSource({ source, tileFile })).toEqual({
		...source,
		tiles: ['pmtiles://https://storage.test/uploads/maps/kort%20%C3%A5-abc123.pmtiles/{z}/{x}/{y}']
	});
});
