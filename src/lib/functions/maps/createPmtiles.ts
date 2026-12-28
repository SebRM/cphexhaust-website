// Packs map tiles into a single PMTiles file, from which browsers only fetch the tiles they need.
// Format: https://github.com/protomaps/PMTiles/blob/main/spec/v3/spec.md

import { zxyToTileId } from 'pmtiles';
import type { Bounds } from './tileGrid.ts';

export interface Tile {
	z: number;
	x: number;
	y: number;
	data: Blob;
}

interface Entry {
	id: number;
	offset: number;
	length: number;
	runLength: number; // 0 if the entry points to another directory
}

const HEADER_SIZE = 127;
// The header and the first directory must be within the first 16 kB, which browsers fetch at once.
const MAX_ROOT_SIZE = 16_384 - HEADER_SIZE;
const ENTRIES_PER_LEAF = 2048;
const TILE_TYPES: Record<string, number> = { 'image/png': 2, 'image/jpeg': 3, 'image/webp': 4 };
const NO_COMPRESSION = 1;

const encodeDirectory = (entries: Entry[]) => {
	const bytes: number[] = [];
	const push = (value: number) => {
		while (value >= 128) {
			bytes.push((value % 128) + 128);
			value = Math.floor(value / 128);
		}
		bytes.push(value);
	};

	push(entries.length);
	entries.forEach(({ id }, i) => push(i ? id - entries[i - 1].id : id));
	entries.forEach(({ runLength }) => push(runLength));
	entries.forEach(({ length }) => push(length));
	entries.forEach(({ offset }) => push(offset + 1)); // 0 has a special meaning
	return new Uint8Array(bytes);
};

export const createPmtiles = (tiles: Tile[], bounds: Bounds, minZoom: number, maxZoom: number): Blob => {
	const sorted = tiles
		.map((tile) => ({ id: zxyToTileId(tile.z, tile.x, tile.y), data: tile.data }))
		.sort((a, b) => a.id - b.id);

	let dataLength = 0;
	const entries = sorted.map(({ id, data }): Entry => {
		const offset = dataLength;
		dataLength += data.size;
		return { id, offset, length: data.size, runLength: 1 };
	});

	// Large maps have more tiles than there is room for in the first directory, so it points to others.
	let root = encodeDirectory(entries);
	const leaves: Uint8Array<ArrayBuffer>[] = [];
	let leavesLength = 0;
	if (root.length > MAX_ROOT_SIZE) {
		const pointers: Entry[] = [];
		for (let i = 0; i < entries.length; i += ENTRIES_PER_LEAF) {
			const leaf = encodeDirectory(entries.slice(i, i + ENTRIES_PER_LEAF));
			pointers.push({ id: entries[i].id, offset: leavesLength, length: leaf.length, runLength: 0 });
			leaves.push(leaf);
			leavesLength += leaf.length;
		}
		root = encodeDirectory(pointers);
	}

	const metadata = new TextEncoder().encode('{}');
	const metadataOffset = HEADER_SIZE + root.length;
	const leavesOffset = metadataOffset + metadata.length;
	const dataOffset = leavesOffset + leavesLength;

	const header = new Uint8Array(HEADER_SIZE);
	const view = new DataView(header.buffer);
	header.set(new TextEncoder().encode('PMTiles'));
	header[7] = 3; // Version
	[
		HEADER_SIZE,
		root.length,
		metadataOffset,
		metadata.length,
		leavesOffset,
		leavesLength,
		dataOffset,
		dataLength,
		entries.length, // Tiles that can be requested
		entries.length, // Entries
		entries.length // Stored tiles
	].forEach((value, i) => view.setBigUint64(8 + i * 8, BigInt(value), true));
	header[96] = 1; // The tiles are in the same order as the entries
	header[97] = NO_COMPRESSION; // Of the directories
	header[98] = NO_COMPRESSION; // Of the tiles, which are already compressed images
	header[99] = TILE_TYPES[sorted[0]?.data.type] ?? 0;
	header[100] = minZoom;
	header[101] = maxZoom;
	const [west, south, east, north] = bounds;
	[west, south, east, north].forEach((value, i) => view.setInt32(102 + i * 4, Math.round(value * 1e7), true));
	header[118] = minZoom;
	view.setInt32(119, Math.round(((west + east) / 2) * 1e7), true);
	view.setInt32(123, Math.round(((south + north) / 2) * 1e7), true);

	return new Blob([header, root, metadata, ...leaves, ...sorted.map(({ data }) => data)], {
		type: 'application/vnd.pmtiles'
	});
};
