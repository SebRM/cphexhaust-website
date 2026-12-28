import { createPmtiles, type Tile } from './createPmtiles.ts';
import type { MapSummary } from './mapDrawing.ts';
import type { WorkerRequest, WorkerResponse } from './mapWorker.ts';
import { countTiles, getTileBlocks, overlaps, type Bounds } from './tileGrid.ts';

// Protects against using all memory and a very large upload. A map of 5 x 5 km has around 5,000 tiles.
export const MAX_TILES = 10_000;

export const MIN_ZOOM = 12;
// More detailed maps, such as sprint maps, can be enlarged more.
export const getMaxZoom = (scale: number) => (scale < 7500 ? 19 : 18);

type Answer<T extends WorkerRequest['type']> = Exclude<
	{ open: { summary: MapSummary }; draw: { bounds: Bounds | undefined }; tiles: { tiles: Tile[] } }[T],
	{ error: string }
>;

const startWorker = () => {
	const worker = new Worker(new URL('./mapWorker.ts', import.meta.url), { type: 'module' });
	const waiting: { resolve: (answer: any) => void; reject: (error: Error) => void }[] = [];

	worker.addEventListener('message', ({ data }: MessageEvent<WorkerResponse>) => {
		const { resolve, reject } = waiting.shift()!;
		if ('error' in data) reject(new Error(data.error));
		else resolve(data);
	});
	worker.addEventListener('error', () => {
		for (const { reject } of waiting.splice(0))
			reject(new Error('Kortet kunne ikke tegnes. Prøv at genindlæse siden.'));
	});

	return {
		ask: <R extends WorkerRequest>(request: R) =>
			new Promise<Answer<R['type']>>((resolve, reject) => {
				waiting.push({ resolve, reject });
				worker.postMessage(request);
			}),
		stop: () => {
			worker.terminate();
			for (const { reject } of waiting.splice(0)) reject(new Error('Tegningen blev afbrudt.'));
		}
	};
};

/** Opens a map file. Remember to close it, since it takes up a lot of memory. */
export const openMapFile = async (file: File) => {
	const workers = [startWorker()];
	const close = () => workers.splice(0).forEach(({ stop }) => stop());

	try {
		const { summary } = await workers[0].ask({ type: 'open', file });

		return {
			summary,
			close,

			/** The area that is covered by the map without the given symbols. */
			getBounds: async (excludedSymbols: string[]) => (await workers[0].ask({ type: 'draw', excludedSymbols })).bounds,

			/** Draws all tiles within the area and packs them into one file. */
			createTiles: async (bounds: Bounds, excludedSymbols: string[], onProgress: (share: number) => void) => {
				const maxZoom = getMaxZoom(summary.scale);
				const blocks = getTileBlocks(bounds, MIN_ZOOM, maxZoom);
				const total = countTiles(blocks);
				if (total > MAX_TILES) throw new Error('Området er for stort. Vælg et mindre område.');

				// Leave some of the computer for other things.
				const workerCount = Math.min(6, Math.max(1, (navigator.hardwareConcurrency ?? 2) - 1), blocks.length);
				while (workers.length < workerCount) {
					const worker = startWorker();
					workers.push(worker);
					// Requests are answered in order, so it isn't necessary to wait. Errors also occur in the next request.
					worker.ask({ type: 'open', file }).catch(() => {});
				}

				const tiles: Tile[] = [];
				let finished = 0;
				let next = 0;
				await Promise.all(
					workers.map(async (worker) => {
						const { bounds: mapBounds } = await worker.ask({ type: 'draw', excludedSymbols });
						if (!mapBounds || !overlaps(bounds, mapBounds)) {
							throw new Error('Der er intet kort i det valgte område.');
						}
						while (next < blocks.length) {
							const block = blocks[next++];
							const answer = await worker.ask({ type: 'tiles', block, bounds });
							tiles.push(...answer.tiles);
							finished += block.columns * block.rows;
							onProgress(finished / total);
						}
					})
				);

				const name = file.name.replace(/\.[^.]*$/, '');
				const content = createPmtiles(tiles, bounds, MIN_ZOOM, maxZoom);
				return {
					file: new File([content], `${name}.pmtiles`, { type: content.type }),
					minZoom: MIN_ZOOM,
					maxZoom
				};
			}
		};
	} catch (error) {
		close();
		throw error;
	}
};

export type OpenedMapFile = Awaited<ReturnType<typeof openMapFile>>;
