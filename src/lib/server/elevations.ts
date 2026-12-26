import { DATAFORDELER_API_KEY } from '$app/env/private';
import { fromArrayBuffer } from 'geotiff';
import proj4 from 'proj4';

// Looks up terrain elevations in Danmarks Højdemodel (DHM), using the WCS service from Datafordeler.
// The service returns a grid of heights for a bounding box, so a small box is fetched for each stretch of the route.

const WCS_URL = 'https://wcs.datafordeler.dk/DHMNedboer/dhm_wcs/1.0.0/WCS';

// DHM is only available in this projection (UTM zone 32N), where coordinates are in metres.
const CRS = 'EPSG:25832';
proj4.defs(CRS, '+proj=utm +zone=32 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs');

// DHM has 5 cells for every 2 metres, i.e. a resolution of 0.4 m.
const CELLS_PER_METRE = 2.5;

// Small boxes fetched in parallel are much faster than large ones, which mostly contain terrain far from the route.
const POINTS_PER_BOX = 60;
const PARALLEL_REQUESTS = 8;

const ATTEMPTS = 3;
const TIMEOUT_MS = 20_000;
const RETRY_DELAY_MS = 500;

type Point = [x: number, y: number];

interface Grid {
	west: number;
	north: number;
	width: number;
	values: ArrayLike<number>; // Row by row, starting in the north-western corner.
}

// Returns the elevation in metres for each [lng, lat] point. Consecutive points should be close to each other.
export const getElevations = async (points: Point[]): Promise<number[]> => {
	if (!DATAFORDELER_API_KEY) throw Error('DATAFORDELER_API_KEY mangler i serverens miljøvariable.');

	const projected = points.map((point) => proj4('EPSG:4326', CRS, point) as Point);

	const boxes: Point[][] = [];
	for (let i = 0; i < projected.length; i += POINTS_PER_BOX) boxes.push(projected.slice(i, i + POINTS_PER_BOX));

	const elevations: number[][] = [];
	let next = 0;

	// Each worker takes the next box when it is done with the previous. Stops early if any of them fails.
	const worker = async () => {
		while (next < boxes.length) {
			const index = next++;
			try {
				const grid = await fetchGrid(boxes[index]);
				elevations[index] = boxes[index].map((point) => interpolate(grid, point));
			} catch (error) {
				next = boxes.length;
				throw error;
			}
		}
	};
	await Promise.all(Array.from({ length: PARALLEL_REQUESTS }, worker));

	return elevations.flat();
};

// Fetches the terrain around the given points.
const fetchGrid = async (points: Point[]): Promise<Grid> => {
	const xs = points.map(([x]) => x);
	const ys = points.map(([, y]) => y);

	// Even metres always lie on a cell boundary, so the service returns the original cells without resampling them.
	// The extra metre ensures that all points are surrounded by cells.
	const roundDown = (value: number) => Math.floor((value - 1) / 2) * 2;
	const roundUp = (value: number) => Math.ceil((value + 1) / 2) * 2;
	const [west, south, east, north] = [
		roundDown(Math.min(...xs)),
		roundDown(Math.min(...ys)),
		roundUp(Math.max(...xs)),
		roundUp(Math.max(...ys))
	];
	const width = (east - west) * CELLS_PER_METRE;
	const height = (north - south) * CELLS_PER_METRE;

	const url = new URL(WCS_URL);
	url.search = new URLSearchParams({
		service: 'WCS',
		version: '1.0.0',
		request: 'GetCoverage',
		coverage: 'dhm_terraen',
		crs: CRS,
		response_crs: CRS,
		bbox: [west, south, east, north].join(','),
		width: String(width),
		height: String(height),
		format: 'GTiff',
		apikey: DATAFORDELER_API_KEY
	}).toString();

	const image = await (await fromArrayBuffer(await download(url))).getImage();
	if (image.getWidth() !== width || image.getHeight() !== height)
		throw Error('Datafordeler returnerede højdedata i en forkert størrelse.');

	const values = (await image.readRasters({ interleave: true })) as ArrayLike<number>;
	const noData = image.getGDALNoData();

	return { west, north, width, values: Array.from(values, (value) => (value === noData ? NaN : value)) };
};

// Downloads a GeoTIFF file and retries if it fails. The url contains the API key, so it must never be part of an error.
const download = async (url: URL): Promise<ArrayBuffer> => {
	let problem = '';

	for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
		if (attempt > 1) await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * (attempt - 1)));

		let response: Response;
		let file: ArrayBuffer;
		try {
			response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
			file = await response.arrayBuffer();
		} catch {
			problem = 'ingen forbindelse';
			continue;
		}

		if (response.status === 401 || response.status === 403)
			throw Error(`Datafordeler afviste API-nøglen (${response.status}).`);

		// Errors can be returned as XML with status 200. TIFF files start with 'II' or 'MM'.
		const start = new TextDecoder().decode(file.slice(0, 2));
		if (response.ok && (start === 'II' || start === 'MM')) return file;

		problem = response.ok ? 'ugyldigt svar' : `status ${response.status}`;
	}

	throw Error(`Kunne ikke hente højdedata fra Datafordeler: ${problem}.`);
};

// Bilinear interpolation between the centres of the four nearest cells.
const interpolate = ({ west, north, width, values }: Grid, [x, y]: Point) => {
	const column = (x - west) * CELLS_PER_METRE - 0.5;
	const row = (north - y) * CELLS_PER_METRE - 0.5;
	const left = Math.floor(column);
	const top = Math.floor(row);
	const dx = column - left;
	const dy = row - top;

	const cell = (c: number, r: number) => values[r * width + c];
	const upper = cell(left, top) * (1 - dx) + cell(left + 1, top) * dx;
	const lower = cell(left, top + 1) * (1 - dx) + cell(left + 1, top + 1) * dx;
	const elevation = upper * (1 - dy) + lower * dy;

	if (!Number.isFinite(elevation)) throw Error('Højdemodellen mangler data for en del af ruten.');
	return elevation;
};
