import type { Feature, Point, Position } from 'geojson';

/** An arrow on the route. It is shown from minZoom, and bearing is its direction in degrees clockwise from north.
 * Where the route is used in both directions, it is a pair of arrows that point away from each other. */
export type DirectionArrow = Feature<Point, { bearing: number; minZoom: number; bothWays: boolean }>;

export const MIN_ARROW_ZOOM = 13;
const MAX_ARROW_ZOOM = 18;

const CLEARANCE = 13; // Minimum distance in pixels from the middle of an arrow to other parts of the route
const PAIR_LENGTH = 19; // Distance in pixels from the middle of a pair of arrows to its tips
const PAIR_DEVIATION = 3; // How many pixels the route can bend away from a pair of arrows
const SPACING = 70; // Minimum distance in pixels between arrows along the route
const STEP = 5; // The route is examined for every 5 metres
const SAME_PATH = 6; // Parts of the route within this many metres of each other are on the same path
const MAX_BEND = 25; // Arrows aren't placed where the route turns more than this many degrees

const METERS_PER_DEGREE = 111_320;
const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

interface Sample {
	x: number; // Metres east
	y: number; // Metres north
	position: Position;
}

const getBearing = (from: Sample, to: Sample) => (Math.atan2(to.x - from.x, to.y - from.y) * 180) / Math.PI;
const getAngleBetween = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180);

/** Places points with equal distance along the route, and converts them to metres. */
const getSamples = (coordinates: Position[], metersPerLng: number): Sample[] => {
	const samples: Sample[] = [];
	let untilNext = 0;

	for (let i = 1; i < coordinates.length; i++) {
		const [lng1, lat1] = coordinates[i - 1];
		const [lng2, lat2] = coordinates[i];
		const length = Math.hypot((lng2 - lng1) * metersPerLng, (lat2 - lat1) * METERS_PER_DEGREE);

		for (; untilNext < length; untilNext += STEP) {
			const t = untilNext / length;
			const lng = lng1 + (lng2 - lng1) * t;
			const lat = lat1 + (lat2 - lat1) * t;
			samples.push({ x: lng * metersPerLng, y: lat * METERS_PER_DEGREE, position: [lng, lat] });
		}
		untilNext -= length;
	}

	return samples;
};

/** Finds places for arrows that show the direction of the route, without covering other parts of it. The arrows that
 * are shown at one zoom level are also shown when zooming further in, where there is room for more.
 *
 * Laps on the same path share their arrows. */
export const getDirectionArrows = (coordinates: Position[]): DirectionArrow[] => {
	if (coordinates.length < 2) return [];

	const metersPerLng = METERS_PER_DEGREE * Math.cos(toRadians(coordinates[0][1]));
	const samples = getSamples(coordinates, metersPerLng);
	const bearings = samples.map((_, i) =>
		getBearing(samples[Math.max(i - 2, 0)], samples[Math.min(i + 2, samples.length - 1)])
	);

	// The world is 512 pixels wide at zoom 0.
	const getMetersPerPixel = (zoom: number) => (360 * metersPerLng) / (512 * 2 ** zoom);
	const maxClearance = CLEARANCE * getMetersPerPixel(MIN_ARROW_ZOOM);

	// Compares a place on the route to the rest of it.
	const examine = (index: number) => {
		const sample = samples[index];

		// The parts right before and after the arrow are not other parts of the route, unless the route has turned back.
		const isConnected = (i: number, to: number, distance: number) =>
			Math.abs(i - to) * STEP <= 2 * (distance + SAME_PATH);

		const nearby: { i: number; distance: number }[] = [];
		for (let i = 0; i < samples.length; i++) {
			const x = samples[i].x - sample.x;
			const y = samples[i].y - sample.y;
			if (Math.abs(x) >= maxClearance || Math.abs(y) >= maxClearance) continue;

			const distance = Math.hypot(x, y);
			if (distance < maxClearance && !isConnected(i, index, distance)) nearby.push({ i, distance });
		}

		// Other times the route uses the same path, in either direction.
		const samePath = nearby
			.filter(({ distance }) => distance <= SAME_PATH)
			.map(({ i }) => ({ i, angle: getAngleBetween(bearings[i], bearings[index]) }))
			.filter(({ angle }) => angle < MAX_BEND || angle > 180 - MAX_BEND);

		return {
			isFirstTime: samePath.every(({ i }) => i > index), // Otherwise the path already has arrows
			bothWays: samePath.some(({ angle }) => angle > 90),
			// The distance in metres to the nearest other part of the route (at most maxClearance)
			clearance: nearby
				.filter(({ i, distance }) => !samePath.some((other) => isConnected(i, other.i, distance)))
				.reduce((clearance, { distance }) => Math.min(clearance, distance), maxClearance)
		};
	};
	const places = samples.map((_, index) => examine(index));

	const isStraight = (index: number) =>
		getAngleBetween(getBearing(samples[index - 3], samples[index]), getBearing(samples[index], samples[index + 3])) <=
		MAX_BEND;

	// A pair of arrows is long, so the path must be straight and used in both directions along all of it.
	const hasRoomForPair = (index: number, metersPerPixel: number) => {
		const count = Math.ceil((PAIR_LENGTH * metersPerPixel) / STEP);
		if (index - count < 0 || index + count >= samples.length) return false;

		const direction = toRadians(bearings[index]);
		for (let i = index - count; i <= index + count; i++) {
			const x = samples[i].x - samples[index].x;
			const y = samples[i].y - samples[index].y;
			const deviation = Math.abs(x * Math.cos(direction) - y * Math.sin(direction));
			if (!places[i].bothWays || deviation > PAIR_DEVIATION * metersPerPixel) return false;
		}
		return true;
	};

	const candidates: number[] = [];
	for (let index = 3; index < samples.length - 3; index += 2) {
		if (places[index].isFirstTime && isStraight(index)) candidates.push(index);
	}

	const arrows = new Map<number, number>(); // Sample index → the zoom level it is shown from
	for (let zoom = MIN_ARROW_ZOOM; zoom <= MAX_ARROW_ZOOM; zoom++) {
		const metersPerPixel = getMetersPerPixel(zoom);

		for (const index of candidates) {
			const { clearance, bothWays } = places[index];
			if (clearance < CLEARANCE * metersPerPixel) continue;
			if (bothWays && !hasRoomForPair(index, metersPerPixel)) continue;
			const isFree = [...arrows.keys()].every((other) => Math.abs(other - index) * STEP >= SPACING * metersPerPixel);
			if (isFree) arrows.set(index, zoom);
		}
	}

	return [...arrows].map(([index, minZoom]) => ({
		type: 'Feature',
		properties: { bearing: Math.round(bearings[index]), minZoom, bothWays: places[index].bothWays },
		geometry: { type: 'Point', coordinates: samples[index].position }
	}));
};
