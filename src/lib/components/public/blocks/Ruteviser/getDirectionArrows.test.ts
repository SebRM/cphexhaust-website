import type { Position } from 'geojson';
import { describe, expect, it } from 'vitest';
import { getDirectionArrows } from './getDirectionArrows.ts';

// Converts metres east and north of a point near the race to coordinates.
const LAT = 55.8;
const METERS_PER_LNG = 111_320 * Math.cos((LAT * Math.PI) / 180);
const toCoordinates = (points: [x: number, y: number][]): Position[] =>
	points.map(([x, y]) => [12.5 + x / METERS_PER_LNG, LAT + y / 111_320]);
const toMeters = ([lng, lat]: Position) => ({ x: (lng - 12.5) * METERS_PER_LNG, y: (lat - LAT) * 111_320 });

describe('getDirectionArrows', () => {
	it('points in the direction of the route', () => {
		const east = getDirectionArrows(
			toCoordinates([
				[0, 0],
				[2000, 0]
			])
		);
		const south = getDirectionArrows(
			toCoordinates([
				[0, 0],
				[0, -2000]
			])
		);

		expect(east.length).toBeGreaterThan(0);
		expect(new Set(east.map(({ properties }) => properties.bearing))).toEqual(new Set([90]));
		expect(new Set(south.map(({ properties }) => Math.abs(properties.bearing)))).toEqual(new Set([180]));
	});

	it('has pairs of arrows only where the same path is used in both directions', () => {
		// North to the path, back and forth on it, and then further north.
		const arrows = getDirectionArrows(
			toCoordinates([
				[0, -1000],
				[0, 0],
				[2000, 0],
				[0, 0],
				[0, 1000]
			])
		);
		const isOnPath = ({ geometry }: (typeof arrows)[number]) => toMeters(geometry.coordinates).x > 20;
		const pairs = arrows.filter(({ properties }) => properties.bothWays);

		expect(pairs.length).toBeGreaterThan(0);
		expect(pairs.every(isOnPath)).toBe(true);
		expect(new Set(pairs.map(({ properties }) => properties.bearing))).toEqual(new Set([90]));
		expect(arrows.filter(({ properties }) => !properties.bothWays).some(isOnPath)).toBe(false);

		// The path only has one set of arrows, although it is used twice.
		const places = pairs.map(({ geometry }) => Math.round(toMeters(geometry.coordinates).x));
		expect(new Set(places).size).toBe(pairs.length);
	});

	it('has the same arrows for two laps as for one', () => {
		const lap: [number, number][] = [
			[0, 0],
			[1000, 0],
			[1000, 1000],
			[0, 1000]
		];
		const oneLap = getDirectionArrows(toCoordinates([...lap, [0, 0]]));
		const twoLaps = getDirectionArrows(toCoordinates([...lap, ...lap, [0, 0]]));

		// The corner where the laps meet is not the end of the route anymore, so there can be room for one more there.
		expect(Math.abs(twoLaps.length - oneLap.length)).toBeLessThanOrEqual(1);
	});

	it('waits to show arrows until they do not cover a parallel part of the route', () => {
		// Two long sides that are 40 metres apart. That is 13 pixels at zoom 13.8.
		const arrows = getDirectionArrows(
			toCoordinates([
				[0, 0],
				[3000, 0],
				[3000, 40],
				[0, 40]
			])
		);
		const inTheMiddle = arrows.filter(({ geometry }) => {
			const { x } = toMeters(geometry.coordinates);
			return x > 100 && x < 2900;
		});

		expect(inTheMiddle.length).toBeGreaterThan(0);
		expect(Math.min(...inTheMiddle.map(({ properties }) => properties.minZoom))).toBe(14);
	});

	it('handles a course without a route', () => {
		expect(getDirectionArrows([])).toEqual([]);
	});
});
