import { PMTiles } from 'pmtiles';
import type { MapLayer, Source } from '#lib/types/maps.js';
import { getMapSource } from '#lib/functions/maps/getMapSource.ts';
import { fromTile, overlaps, TILE_SIZE } from '#lib/functions/maps/tileGrid.ts';
import { createPageProjection, getScale, pageSizes, type MapView } from './pageProjection.ts';

/** A part of the map on the page. The measures are in mm. */
export interface MapPiece {
	y: number;
	height: number;
	canvas: HTMLCanvasElement;
}

const MAX_PIECE_PIXELS = 9_000_000; // iPhones can't draw on canvases with more than about 16 million pixels
const OVERLAP = 2; // Pixels. Otherwise some PDF viewers show a thin line between the pieces.
const CONCURRENT_TILES = 8;
const DEFAULT_MAX_ZOOM = 19;

/** The zoom level whose tiles have enough pixels, or slightly fewer, for the given resolution. */
export const getTileZoom = (metresPerWorld: number, metresPerPixel: number, tilePixels: number, source: Source) => {
	const zoom = Math.ceil(Math.log2(metresPerWorld / tilePixels / metresPerPixel) - 0.25);
	return Math.min(Math.max(zoom, source.minzoom ?? 0), source.maxzoom ?? DEFAULT_MAX_ZOOM);
};

const pmtilesFiles = new Map<string, PMTiles>();

/** Downloads a tile. Undefined if the map doesn't have it, which is normal outside the area of the map. */
const fetchTile = async (address: string, z: number, x: number, y: number, signal?: AbortSignal) => {
	const pmtiles = address.match(/^pmtiles:\/\/(.+)\/\{z\}\/\{x\}\/\{y\}$/)?.[1];
	if (pmtiles) {
		if (!pmtilesFiles.has(pmtiles)) pmtilesFiles.set(pmtiles, new PMTiles(pmtiles));
		const tile = await pmtilesFiles.get(pmtiles)!.getZxy(z, x, y, signal);
		return tile && new Blob([tile.data]);
	}

	const url = address.replace('{z}', `${z}`).replace('{x}', `${x}`).replace('{y}', `${y}`);
	const response = await fetch(url, { signal });
	if (response.status === 404) return undefined;
	if (!response.ok) throw new Error(`fejlkode ${response.status}`);
	return response.blob();
};

// Tiles are kept, so moving the map in the preview doesn't download them again.
const MAX_CACHED_TILES = 400;
const cache = new Map<string, Blob | undefined>();

const getTile = async (address: string, z: number, x: number, y: number, signal?: AbortSignal) => {
	const key = `${address} ${z} ${x} ${y}`;
	if (!cache.has(key)) {
		cache.set(key, await fetchTile(address, z, x, y, signal));
		if (cache.size > MAX_CACHED_TILES) cache.delete(cache.keys().next().value!);
	}
	return cache.get(key);
};

/** Draws the part of the map that is on the page. Throws if any of it can't be downloaded, so no PDF has holes. */
export const renderMap = async (
	view: MapView,
	map: Pick<MapLayer, 'source' | 'tileFile'>,
	dpi: number,
	signal?: AbortSignal
): Promise<MapPiece[]> => {
	const { width: pageWidth, height: pageHeight } = pageSizes[view.pageSize];
	const { origin, mmPerWorld, metresPerWorld } = createPageProjection(view);
	const source = getMapSource(map);

	const pixelsPerMm = dpi / 25.4;
	const width = Math.round(pageWidth * pixelsPerMm);
	const height = Math.round(pageHeight * pixelsPerMm);

	const tilePixels = map.tileFile?.address ? TILE_SIZE : 256;
	const z = getTileZoom(metresPerWorld, getScale(view) / 1000 / pixelsPerMm, tilePixels, source);
	const pixelsPerTile = (mmPerWorld * pixelsPerMm) / 2 ** z;
	const [left, top] = origin.map((position) => position * 2 ** z);

	const pieceHeight = Math.min(Math.floor(MAX_PIECE_PIXELS / width), height);
	const pieces: (MapPiece & { from: number; context: CanvasRenderingContext2D })[] = [];
	for (let from = 0; from < height; from += pieceHeight) {
		const canvas = document.createElement('canvas');
		canvas.width = width;
		canvas.height = Math.min(pieceHeight + OVERLAP, height - from);
		const context = canvas.getContext('2d')!;
		context.fillStyle = '#fff';
		context.fillRect(0, 0, canvas.width, canvas.height);
		context.imageSmoothingQuality = 'high';
		pieces.push({ y: from / pixelsPerMm, height: canvas.height / pixelsPerMm, canvas, from, context });
	}

	const tiles: { x: number; y: number }[] = [];
	for (let x = Math.floor(left); x < left + width / pixelsPerTile; x++) {
		for (let y = Math.floor(top); y < top + height / pixelsPerTile; y++) {
			const [west, north] = fromTile(x, y, z);
			const [east, south] = fromTile(x + 1, y + 1, z);
			if (!source.bounds || overlaps([west, south, east, north], source.bounds)) tiles.push({ x, y });
		}
	}

	let drawn = 0;
	const drawTiles = async () => {
		for (let tile = tiles.pop(); tile; tile = tiles.pop()) {
			const { x, y } = tile;
			const blob = await getTile(source.tiles[0], z, x, y, signal);
			signal?.throwIfAborted();
			if (!blob) continue;

			const image = await createImageBitmap(blob);
			// Whole pixels, as there would otherwise be thin lines between the tiles.
			const [x1, x2] = [x, x + 1].map((position) => Math.round((position - left) * pixelsPerTile));
			const [y1, y2] = [y, y + 1].map((position) => Math.round((position - top) * pixelsPerTile));
			for (const { context, from } of pieces) context.drawImage(image, x1, y1 - from, x2 - x1, y2 - y1);
			image.close();
			drawn++;
		}
	};

	try {
		await Promise.all(Array.from({ length: CONCURRENT_TILES }, drawTiles));
	} catch (error) {
		tiles.length = 0; // Stops the other downloads
		if (signal?.aborted) throw error;
		console.error('Could not download the map:', error);
		throw new Error('Kortet kunne ikke hentes. Prøv igen, eller vælg et andet kort.', { cause: error });
	}
	if (!drawn) throw new Error('Kortet dækker ikke det område, som layoutet viser.');

	return pieces.map(({ y, height, canvas }) => ({ y, height, canvas }));
};
