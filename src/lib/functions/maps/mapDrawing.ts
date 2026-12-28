import { mapToSvgParts, readMap } from '#lib/vendor/panmap/index.ts';
import { createGeoreference } from './georeference.ts';
import { fromTile, TILE_SIZE, toTile, type Bounds, type TileBlock } from './tileGrid.ts';

export interface SymbolSummary {
	id: string;
	code: string;
	name: string;
	count: number; // Number of objects on the map
}

export interface MapSummary {
	scale: number;
	symbols: SymbolSummary[];
}

type Box = [left: number, top: number, right: number, bottom: number];

const NUMBER = /-?[\d.]+(?:e-?\d+)?/g;

// The area that an SVG element covers, or undefined if it isn't known. It may be slightly too large.
export const getBox = (node: string): Box | undefined => {
	const box: Box = [Infinity, Infinity, -Infinity, -Infinity];
	const include = (x: number, y: number, radius = 0) => {
		box[0] = Math.min(box[0], x - radius);
		box[1] = Math.min(box[1], y - radius);
		box[2] = Math.max(box[2], x + radius);
		box[3] = Math.max(box[3], y + radius);
	};

	for (const [, path] of node.matchAll(/ d="([^"]*)"/g)) {
		const numbers = path.match(NUMBER) ?? [];
		for (let i = 0; i + 1 < numbers.length; i += 2) include(Number(numbers[i]), Number(numbers[i + 1]));
	}
	for (const [, x, y, radius] of node.matchAll(/<circle cx="([^"]*)" cy="([^"]*)" r="([^"]*)"/g)) {
		include(Number(x), Number(y), Number(radius));
	}
	if (!box.every(Number.isFinite)) return;

	// Pointed corners can reach up to four times as far as half the width of the line.
	const widths = [...node.matchAll(/stroke-width="([^"]*)"/g)].map(([, width]) => Number(width) || 0);
	const margin = Math.max(0, ...widths) * 2;
	return [box[0] - margin, box[1] - margin, box[2] + margin, box[3] + margin];
};

/** Opens the content of an .omap, .xmap or .ocd file. Throws an error with a message to the user if it can't be used. */
export const openMap = (data: Uint8Array) => {
	let map: ReturnType<typeof readMap>;
	try {
		map = readMap(data);
	} catch (error) {
		console.error(error);
		throw new Error('Filen kunne ikke læses. Den skal være fra OpenOrienteering Mapper eller OCAD 10 eller nyere.', {
			cause: error
		});
	}

	const georeference = createGeoreference(map.georeferencing);

	// Colours that only consist of black ink would otherwise become slightly blue.
	for (const color of map.colors) {
		if (!color?.cmyk) continue;
		const [cyan, magenta, yellow, black] = color.cmyk;
		if (cyan || magenta || yellow || !black) continue;
		const value = Math.round(255 * (1 - black));
		color.rgb = `rgb(${value}, ${value}, ${value})`;
	}

	// Text is typically titles and credits around the map, and drawing it would require the fonts.
	const isDrawable = ({ type, hidden }: { type?: string; hidden?: boolean }) => type !== 'text' && !hidden;

	const counts = new Map<string, number>();
	for (const object of map.objects) {
		if (!isDrawable(object)) continue;
		const id = String(object.symbolId);
		counts.set(id, (counts.get(id) ?? 0) + 1);
	}

	const summary: MapSummary = {
		scale: map.georeferencing!.scale!,
		symbols: map.symbols
			.filter(({ id, hidden }) => !hidden && counts.has(String(id)))
			.map(({ id, code, name }) => ({
				id: String(id),
				code: String(code ?? ''),
				name: String(name ?? ''),
				count: counts.get(String(id))!
			}))
			.sort((a, b) => a.code.localeCompare(b.code, 'da', { numeric: true }))
	};

	/** Draws the map without the symbols with the given ids. */
	const draw = (excludedSymbols: string[]) => {
		const excluded = new Set(excludedSymbols);
		const { defs, nodes } = mapToSvgParts(
			map,
			(object) => isDrawable(object) && !excluded.has(String(object.symbolId))
		);
		const elements = nodes.map((node) => ({ node, box: getBox(node) }));
		const patterns = new Map(defs.map((pattern) => [/ id="([^"]*)"/.exec(pattern)?.[1], pattern]));

		/** The area that is covered by the map, or undefined if it is empty. */
		const getBounds = (): Bounds | undefined => {
			const total: Box = [Infinity, Infinity, -Infinity, -Infinity];
			for (const { box } of elements) {
				if (!box) continue;
				total[0] = Math.min(total[0], box[0]);
				total[1] = Math.min(total[1], box[1]);
				total[2] = Math.max(total[2], box[2]);
				total[3] = Math.max(total[3], box[3]);
			}
			if (!total.every(Number.isFinite)) return;

			const [left, top, right, bottom] = total;
			const corners = [
				[left, top],
				[right, top],
				[left, bottom],
				[right, bottom]
			].map(([x, y]) => georeference.toLngLat(x, y));
			const lngs = corners.map(([lng]) => lng);
			const lats = corners.map(([, lat]) => lat);
			return [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)];
		};

		/** An SVG image of a block of tiles, and the part of it that is inside the area, in pixels. */
		const drawBlock = ({ z, x, y, columns, rows }: TileBlock, bounds: Bounds) => {
			const width = columns * TILE_SIZE;
			const height = rows * TILE_SIZE;
			const [west, south, east, north] = bounds;

			// The part of the block that is inside the area, in pixels.
			const [areaLeft, areaTop] = toTile(west, north, z);
			const [areaRight, areaBottom] = toTile(east, south, z);
			const left = Math.max(0, (areaLeft - x) * TILE_SIZE);
			const top = Math.max(0, (areaTop - y) * TILE_SIZE);
			const right = Math.min(width, (areaRight - x) * TILE_SIZE);
			const bottom = Math.min(height, (areaBottom - y) * TILE_SIZE);

			// The transformation from map units to pixels, found from three corners of that part. The projections differ,
			// but the difference is much less than a pixel within such a small area.
			const toMap = (pixelX: number, pixelY: number) =>
				georeference.toMap(...fromTile(x + pixelX / TILE_SIZE, y + pixelY / TILE_SIZE, z));
			const origin = toMap(left, top);
			const alongX = toMap(right, top).map((value, i) => (value - origin[i]) / (right - left));
			const alongY = toMap(left, bottom).map((value, i) => (value - origin[i]) / (bottom - top));
			const determinant = alongX[0] * alongY[1] - alongX[1] * alongY[0];
			const [a, b, c, d] = [alongY[1], -alongX[1], -alongY[0], alongX[0]].map((value) => value / determinant);
			const e = left - (a * origin[0] + c * origin[1]);
			const f = top - (b * origin[0] + d * origin[1]);

			// Only include what is visible, so the image doesn't take long to draw.
			const corners = [
				[left, top],
				[right, top],
				[left, bottom],
				[right, bottom]
			].map(([pixelX, pixelY]) => toMap(pixelX, pixelY));
			const xs = corners.map((corner) => corner[0]);
			const ys = corners.map((corner) => corner[1]);
			const view: Box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
			const visible = elements
				.filter(({ box }) => !box || (box[0] < view[2] && box[2] > view[0] && box[1] < view[3] && box[3] > view[1]))
				.map(({ node }) => node)
				.join('');

			const usedPatterns = new Set([...visible.matchAll(/url\(#([^)]*)\)/g)].map(([, id]) => id));
			const usedDefs = [...usedPatterns].map((id) => patterns.get(id) ?? '').join('');

			// The area isn't cut out with a clip path here, because that makes resvg around 50 times slower.
			const svg =
				`<svg xmlns="http://www.w3.org/2000/svg" fill="transparent" width="${width}" height="${height}">` +
				`<defs>${usedDefs}</defs><rect width="${width}" height="${height}" fill="white"/>` +
				`<g transform="matrix(${[a, b, c, d, e, f].join(' ')})">${visible}</g></svg>`;
			return { svg, left, top, right, bottom };
		};

		return { getBounds, drawBlock };
	};

	return { summary, draw };
};

export type OpenedMap = ReturnType<typeof openMap>;
export type MapDrawing = ReturnType<OpenedMap['draw']>;
