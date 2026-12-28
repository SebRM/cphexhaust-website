import type { Bounds } from './tileGrid.ts';

const METRES_PER_DEGREE = 111_195; // Of latitude. Longitudes are closer together away from the equator.
const MIN_SIZE = 10; // Metres. Keeps the handles apart, so the area can't disappear or be turned inside out.

const metresPerLng = (lat: number) => METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180);

/** The size of the area, measured through its middle, eg. '520x1654 m'. */
export const formatBoundsSize = ([west, south, east, north]: Bounds) => {
	const width = Math.round((east - west) * metresPerLng((south + north) / 2));
	const height = Math.round((north - south) * METRES_PER_DEGREE);
	return `${width}x${height} m`;
};

/** A point on the edge that can be dragged. -1 is west or south, 1 is east or north, and 0 is the middle. */
export interface BoundsHandle {
	x: -1 | 0 | 1;
	y: -1 | 0 | 1;
}

/** The handles on the corners and sides, and one in the middle which moves the whole area. */
export const boundsHandles: BoundsHandle[] = ([-1, 0, 1] as const).flatMap((y) =>
	([-1, 0, 1] as const).map((x) => ({ x, y }))
);

const between = (a: number, b: number, side: number) => a + ((b - a) * (side + 1)) / 2;

export const getHandlePosition = ([west, south, east, north]: Bounds, { x, y }: BoundsHandle): [number, number] => [
	between(west, east, x),
	between(south, north, y)
];

// 0.1 metres, which is more precise than anyone can drag.
const round = (value: number) => Math.round(value * 1_000_000) / 1_000_000;

/** The bounds after a handle has been dragged to a new position. */
export const dragHandle = (bounds: Bounds, handle: BoundsHandle, lng: number, lat: number): Bounds => {
	let [west, south, east, north] = bounds;

	if (!handle.x && !handle.y) {
		const [middleLng, middleLat] = getHandlePosition(bounds, handle);
		const [moveX, moveY] = [lng - middleLng, lat - middleLat];
		return [west + moveX, south + moveY, east + moveX, north + moveY].map(round) as Bounds;
	}

	const minWidth = MIN_SIZE / metresPerLng(south);
	const minHeight = MIN_SIZE / METRES_PER_DEGREE;
	if (handle.x < 0) west = Math.min(lng, east - minWidth);
	if (handle.x > 0) east = Math.max(lng, west + minWidth);
	if (handle.y < 0) south = Math.min(lat, north - minHeight);
	if (handle.y > 0) north = Math.max(lat, south + minHeight);
	return [west, south, east, north].map(round) as Bounds;
};
