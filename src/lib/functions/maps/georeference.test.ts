import { describe, expect, test } from 'vitest';
import { createGeoreference } from './georeference';

const crs = (projected = {}, other = {}) => ({
	scale: 10_000,
	projected: {
		id: 'UTM',
		spec: { language: 'PROJ.4', value: '+proj=utm +zone=32 +datum=WGS84' },
		refPoint: { x: 700_000, y: 6_190_000 },
		...projected
	},
	...other
});

// The distance between two positions in metres. Accurate enough for the short distances here.
const distance = ([lngA, latA]: number[], [lngB, latB]: number[]) =>
	Math.hypot((lngA - lngB) * Math.cos((latA * Math.PI) / 180), latA - latB) * 111_320;

describe('createGeoreference', () => {
	test('positions are converted to the globe and back', () => {
		const { toMap, toLngLat } = createGeoreference(crs({}, { grivation: 3, refPoint: { x: 10, y: 35 } }));
		const [x, y] = toMap(...toLngLat(12_345, -6789));
		expect(x).toBeCloseTo(12_345, 2);
		expect(y).toBeCloseTo(-6789, 2);
	});

	test('the reference point of the map is placed at the projected reference point', () => {
		// 0.01 mm on the map, but millimetres in the reference point
		const { toLngLat } = createGeoreference(crs({}, { refPoint: { x: 10, y: 35 } }));
		const { toLngLat: withoutOffset } = createGeoreference(crs());
		expect(distance(toLngLat(1000, 3500), withoutOffset(0, 0))).toBeLessThan(0.01);
	});

	test('one centimetre is 100 metres in the scale 1:10,000, and up on the map is north', () => {
		const { toLngLat } = createGeoreference(crs());
		const [start, up] = [toLngLat(0, 0), toLngLat(0, -1000)];
		expect(distance(start, up)).toBeGreaterThan(99);
		expect(distance(start, up)).toBeLessThan(101);
		expect(up[1]).toBeGreaterThan(start[1]);
	});

	test('the grid scale factor is used, but not the auxiliary scale factor, which it includes', () => {
		const measure = (other: object) => {
			const { toLngLat } = createGeoreference(crs({}, other));
			return distance(toLngLat(0, 0), toLngLat(100_000, 0));
		};
		expect(measure({ gridScaleFactor: 1.01 }) / measure({})).toBeCloseTo(1.01, 4);
		expect(measure({ auxiliaryScaleFactor: 1.01 })).toBe(measure({}));
	});

	test('OCAD files give the coordinate system as an EPSG code', () => {
		const position = createGeoreference(crs()).toLngLat(5000, 5000);
		for (const projected of [
			{ spec: { language: 'PROJ.4', value: '+init=epsg:25832' } },
			{ spec: undefined, parameter: '25832' }
		]) {
			expect(distance(createGeoreference(crs(projected)).toLngLat(5000, 5000), position)).toBeLessThan(1);
		}
	});

	test('maps without a usable position are rejected with an explanation', () => {
		expect(() => createGeoreference(undefined)).toThrow('ikke georefereret');
		expect(() => createGeoreference(crs({ refPoint: undefined }))).toThrow('ikke georefereret');
		expect(() => createGeoreference(crs({ spec: undefined, parameter: '9999' }))).toThrow('EPSG:9999');
	});
});
