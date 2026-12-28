export type Bounds = [west: number, south: number, east: number, north: number];

/** A block of neighbouring tiles that are drawn as one image, which is much faster than drawing them one by one. */
export interface TileBlock {
	z: number;
	x: number;
	y: number;
	columns: number;
	rows: number;
}

// Tiles are twice the size that they are shown at, so they are sharp on phones and other screens with small pixels.
export const TILE_SIZE = 512;
export const SHOWN_TILE_SIZE = 256;

const BLOCK_SIZE = 4;

/** The position of a longitude and latitude in tiles. The whole part is the number of the tile. */
export const toTile = (lng: number, lat: number, z: number): [number, number] => {
	const angle = (lat * Math.PI) / 180;
	return [((lng + 180) / 360) * 2 ** z, ((1 - Math.asinh(Math.tan(angle)) / Math.PI) / 2) * 2 ** z];
};

export const fromTile = (x: number, y: number, z: number): [number, number] => [
	(x / 2 ** z) * 360 - 180,
	(Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / 2 ** z))) * 180) / Math.PI
];

export const isValidBounds = (bounds: unknown): bounds is Bounds =>
	Array.isArray(bounds) &&
	bounds.length === 4 &&
	bounds.every(Number.isFinite) &&
	bounds[0] >= -180 &&
	bounds[2] <= 180 &&
	bounds[1] >= -85 &&
	bounds[3] <= 85 &&
	bounds[0] < bounds[2] &&
	bounds[1] < bounds[3];

export const overlaps = (a: Bounds, b: Bounds) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/** Divides the tiles that cover the area into blocks. */
export const getTileBlocks = ([west, south, east, north]: Bounds, minZoom: number, maxZoom: number) => {
	const blocks: TileBlock[] = [];

	for (let z = minZoom; z <= maxZoom; z++) {
		const [firstX, firstY] = toTile(west, north, z).map(Math.floor);
		const [lastX, lastY] = toTile(east, south, z).map((position) => Math.ceil(position) - 1);

		for (let x = firstX; x <= lastX; x += BLOCK_SIZE) {
			for (let y = firstY; y <= lastY; y += BLOCK_SIZE) {
				const columns = Math.min(BLOCK_SIZE, lastX - x + 1);
				const rows = Math.min(BLOCK_SIZE, lastY - y + 1);
				blocks.push({ z, x, y, columns, rows });
			}
		}
	}

	return blocks;
};

export const countTiles = (blocks: TileBlock[]) => blocks.reduce((sum, { columns, rows }) => sum + columns * rows, 0);
