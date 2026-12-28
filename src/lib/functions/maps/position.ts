export type Position = [lng: number, lat: number];

export const isValidPosition = (value: unknown): value is Position =>
	Array.isArray(value) &&
	value.length >= 2 &&
	Number.isFinite(value[0]) &&
	Number.isFinite(value[1]) &&
	Math.abs(value[0]) <= 180 &&
	Math.abs(value[1]) <= 85; // Maps end here

/** Latitude first, as in Google Maps and most other apps, so positions can be copied to and from them. */
export const formatPosition = ([lng, lat]: Position) => `${lat}, ${lng}`;

/** Reads a position written like formatPosition does. Undefined if it isn't valid. */
export const parsePosition = (text: string): Position | undefined => {
	const parts = text.split(',').map((part) => (part.trim() ? Number(part) : NaN));
	const position = parts.toReversed();
	return parts.length === 2 && isValidPosition(position) ? position : undefined;
};

/** 0.1 metres, which is more precise than anyone can drag. */
export const roundPosition = ([lng, lat]: Position): Position => [
	Math.round(lng * 1_000_000) / 1_000_000,
	Math.round(lat * 1_000_000) / 1_000_000
];
