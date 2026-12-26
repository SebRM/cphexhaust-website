import { beforeEach, expect, test, vi } from 'vitest';
import { writeArrayBuffer } from 'geotiff';
import proj4 from 'proj4';
import { getElevations } from './elevations';

const KEY = 'secret-test-key'; // From src/tests/setup.ts.

// Retries wait before trying again. Don't spend time on that in the tests.
beforeEach(() => {
	vi.stubGlobal('setTimeout', (callback: () => void) => queueMicrotask(callback));
});

let requests: URLSearchParams[];

// Responds with a GeoTIFF where each cell has the height of the terrain at its centre.
const terrainFile = (url: URL, terrain: (x: number, y: number) => number) => {
	const [west, , , north] = url.searchParams.get('bbox')!.split(',').map(Number);
	const width = Number(url.searchParams.get('width'));
	const height = Number(url.searchParams.get('height'));
	const values = Float32Array.from({ length: width * height }, (_, i) =>
		terrain(west + ((i % width) + 0.5) * 0.4, north - (Math.floor(i / width) + 0.5) * 0.4)
	);
	const metadata = { width, height, SampleFormat: [3], BitsPerSample: [32], GDAL_NODATA: '-9999' };
	return new Response(writeArrayBuffer(values, metadata) as ArrayBuffer);
};

const stubTerrain = (terrain: (x: number, y: number) => number) => {
	requests = [];
	vi.stubGlobal('fetch', async (url: URL) => {
		requests.push(url.searchParams);
		// Let earlier requests finish last, to test that the order of the points is preserved.
		for (let i = 0; i < 100 - requests.length * 10; i++) await Promise.resolve();
		return terrainFile(url, terrain);
	});
};

// Terrain is defined relative to this point, as 32 bit floats cannot store the full coordinates precisely.
const X = 720_000;
const Y = 6_190_000;
const toLngLat = ([x, y]: number[]) => proj4('EPSG:25832', 'EPSG:4326', [X + x, Y + y]) as [number, number];

const slope = (x: number, y: number) => 20 + (x - X) * 0.1 + (y - Y) * 0.05;
const expectSlope = (elevations: number[], points: number[][]) => {
	expect(elevations.length).toBe(points.length);
	points.forEach(([x, y], i) => expect(elevations[i]).toBeCloseTo(slope(X + x, Y + y), 3));
};

test('gives every point its own elevation, in the right order', async () => {
	stubTerrain(slope);
	const route = Array.from({ length: 1000 }, (_, i) => [i * 0.7, Math.sin(i / 20) * 30]);

	expectSlope(await getElevations(route.map(toLngLat)), route);
	expect(requests.length).toBeGreaterThan(8);
});

test('interpolates between cells, also at the edges of cells and boxes', async () => {
	stubTerrain(slope);
	const points = [
		[0, 0],
		[0.2, 0.2],
		[0.4, 0.4],
		[1, 1],
		[2, 2],
		[1.999, 2.001]
	];

	expectSlope(await getElevations(points.map(toLngLat)), points);
	// A single point has no extent, but still needs the cells around it.
	for (const point of points) expectSlope(await getElevations([toLngLat(point)]), [point]);
});

test('requests the original 0.4 m cells', async () => {
	stubTerrain(slope);
	await getElevations([toLngLat([0.3, 0.7]), toLngLat([31.3, 17.9])]);

	const [west, south, east, north] = requests[0].get('bbox')!.split(',').map(Number);
	expect(Number(requests[0].get('width'))).toBe((east - west) * 2.5);
	expect(Number(requests[0].get('height'))).toBe((north - south) * 2.5);
	expect([west % 2, south % 2]).toEqual([0, 0]);
	expect(requests[0].get('coverage')).toBe('dhm_terraen');
	expect(requests[0].get('apikey')).toBe(KEY);
});

test('tries again when a request fails', async () => {
	let attempts = 0;
	vi.stubGlobal('fetch', async (url: URL) => {
		attempts++;
		if (attempts === 1) throw TypeError('fetch failed');
		if (attempts === 2) return new Response('busy', { status: 503 });
		return terrainFile(url, slope);
	});

	expectSlope(await getElevations([toLngLat([5, 5])]), [[5, 5]]);
});

const failures: [string, string, (url: URL) => Response | Promise<Response>][] = [
	['the API key is rejected', 'afviste API-nøglen', () => new Response(null, { status: 401 })],
	['the service is down', 'status 500', () => new Response('error', { status: 500 })],
	['the service reports an error as XML', 'ugyldigt svar', () => new Response('<ServiceExceptionReport/>')],
	['there is no connection', 'ingen forbindelse', (url) => Promise.reject(TypeError(`fetch failed: ${url}`))],
	['the terrain model has no data', 'mangler data', (url) => terrainFile(url, () => -9999)]
];

test.each(failures)('fails without revealing the API key when %s', async (_, message, respond) => {
	vi.stubGlobal('fetch', async (url: URL) => respond(url));

	const error = await getElevations([toLngLat([0, 0])]).catch((e) => e);
	expect(error).toBeInstanceOf(Error);
	expect(error.message).toContain(message);
	expect(String(error.stack) + String(error.cause)).not.toContain(KEY);
});
