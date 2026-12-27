import type { Position } from 'geojson';

const round = (value: number, decimals: number) => Number(value.toFixed(decimals));

/** Rounds a point of a dataTrack ([lng, lat, elevation, distance]) to what is relevant for display (at most 6 cm),
 * as the points are downloaded by all visitors. */
export const roundDataPoint = ([lng, lat, elevation, distance]: Position) => [
	round(lng, 6),
	round(lat, 6),
	round(elevation, 2),
	round(distance, 1)
];
