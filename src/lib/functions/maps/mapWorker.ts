// Draws map tiles in the background, so the page doesn't freeze. Several of these run at the same time.
import { initWasm, Resvg } from '@resvg/resvg-wasm';
import resvgUrl from '@resvg/resvg-wasm/index_bg.wasm?url';
import { openMap, type MapDrawing, type MapSummary, type OpenedMap } from './mapDrawing.ts';
import { TILE_SIZE, type Bounds, type TileBlock } from './tileGrid.ts';
import type { Tile } from './createPmtiles.ts';

export type WorkerRequest =
	| { type: 'open'; file: File }
	| { type: 'draw'; excludedSymbols: string[] }
	| { type: 'tiles'; block: TileBlock; bounds: Bounds };

export type WorkerResponse =
	{ summary: MapSummary } | { bounds: Bounds | undefined } | { tiles: Tile[] } | { error: string };

let map: OpenedMap;
let drawing: MapDrawing;
let resvgReady: Promise<unknown> | undefined;

const createTiles = async (block: TileBlock, bounds: Bounds): Promise<Tile[]> => {
	const { svg, left, top, right, bottom } = drawing.drawBlock(block, bounds);

	resvgReady ??= initWasm(fetch(resvgUrl));
	await resvgReady;

	const renderer = new Resvg(svg, { font: { loadSystemFonts: false } });
	const image = renderer.render();
	const pixels = new Uint8ClampedArray(image.pixels);
	const { width, height } = image;
	image.free();
	renderer.free();

	const imageData = new ImageData(pixels, width, height);
	const [x, y] = [Math.round(left), Math.round(top)];
	const [visibleWidth, visibleHeight] = [Math.round(right) - x, Math.round(bottom) - y];
	const canvas = new OffscreenCanvas(TILE_SIZE, TILE_SIZE);
	const context = canvas.getContext('2d')!;
	const tiles: Tile[] = [];

	for (let column = 0; column < block.columns; column++) {
		for (let row = 0; row < block.rows; row++) {
			// Everything outside the area is transparent.
			context.clearRect(0, 0, TILE_SIZE, TILE_SIZE);
			context.putImageData(imageData, -column * TILE_SIZE, -row * TILE_SIZE, x, y, visibleWidth, visibleHeight);

			// Browsers that can't create WebP images make a PNG instead.
			const data = await canvas.convertToBlob({ type: 'image/webp', quality: 1 });
			tiles.push({ z: block.z, x: block.x + column, y: block.y + row, data });
		}
	}
	return tiles;
};

const handle = async (request: WorkerRequest): Promise<WorkerResponse> => {
	switch (request.type) {
		case 'open':
			map = openMap(new Uint8Array(await request.file.arrayBuffer()));
			return { summary: map.summary };
		case 'draw':
			drawing = map.draw(request.excludedSymbols);
			return { bounds: drawing.getBounds() };
		case 'tiles':
			return { tiles: await createTiles(request.block, request.bounds) };
	}
};

// Requests are answered one at a time, in the order they were sent.
let queue = Promise.resolve();
addEventListener('message', ({ data }: MessageEvent<WorkerRequest>) => {
	queue = queue.then(async () => {
		const response = await handle(data).catch((error) => {
			console.error(error);
			return { error: error instanceof Error ? error.message : String(error) };
		});
		postMessage(response);
	});
});
