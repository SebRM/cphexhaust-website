import { beforeEach, expect, test, vi } from 'vitest';
import type { Feature, Position } from 'geojson';
import courseParser from './courseParser';

// The only part of these tests that knows the format of the elevation API. Update this if the API is replaced.
// Responds with the elevation given by the function for each requested point.
const stubElevationApi = (getElevation: (lng: number, lat: number) => number) => {
	vi.stubGlobal('fetch', async (_url: string, init: RequestInit) => {
		const { points } = JSON.parse(init.body as string) as { points: [number, number][] };
		return Response.json({ elevations: points.map(([lng, lat]) => getElevation(lng, lat)) });
	});
};

const course = (coordinates: Position[]): Feature => ({
	type: 'Feature',
	properties: {},
	geometry: { type: 'LineString', coordinates }
});

const parse = async (coordinates: Position[]) => {
	const result = await courseParser(course(coordinates), () => {});
	return { ...result, data: JSON.parse(result.dataTrack!).geometry.coordinates as [number, number, number, number][] };
};

// 0.01 degrees of latitude is approximately 1112 m.
const north: Position[] = [
	[12.54, 55.7],
	[12.54, 55.71]
];
const northAndBack: Position[] = [...north, [12.54, 55.7]];

// Rises 100 m for every 0.01 degrees north.
const slope = (_lng: number, lat: number) => (lat - 55.7) * 10_000;

beforeEach(() => stubElevationApi(slope));

test('calculates the distance in metres', async () => {
	expect((await parse(north)).distance).toBeCloseTo(1112, 0);
	expect((await parse(northAndBack)).distance).toBeCloseTo(2224, 0);
});

test('only counts climbing, not descending, as elevation gain', async () => {
	expect((await parse(north)).elevation).toBeCloseTo(100, 1);
	expect((await parse([...north].reverse())).elevation).toBeCloseTo(0, 5);
	expect((await parse([...northAndBack, [12.54, 55.71]])).elevation).toBeCloseTo(200, -1);
});

test('stores [lng, lat, elevation, cumulative distance] roughly every 5 metres', async () => {
	const { data, distance } = await parse(north);

	expect(data[0]).toEqual([12.54, 55.7, expect.closeTo(0, 5), 0]);
	expect(data.length).toBeGreaterThan(distance! / 5.5);
	expect(data.length).toBeLessThan(distance! / 4.5);

	for (let i = 1; i < data.length; i++) {
		expect(data[i][3]).toBeGreaterThan(data[i - 1][3]);
		expect(data[i][3] - data[i - 1][3]).toBeLessThan(6.1);
	}
});

test('gives every point its own elevation when the points are split over many requests', async () => {
	// Around 2200 points, which is more than one request.
	const { data } = await parse(northAndBack);

	expect(data.length).toBeGreaterThan(300);
	for (const [lng, lat, elevation] of data) expect(elevation).toBeCloseTo(slope(lng, lat), 1); // Stored values are rounded.
});

test('keeps the original track and its start and finish', async () => {
	const result = await parse(north);

	expect(JSON.parse(result.displayTrack!)).toEqual(course(north));
	expect(result.startPoint!.slice(0, 2)).toEqual(north[0]);
	expect(result.finishPoint!.slice(0, 2)).toEqual(north[1]);
});

test('rejects anything other than a LineString', async () => {
	const point: Feature = { type: 'Feature', properties: {}, geometry: { type: 'Point', coordinates: [12.54, 55.7] } };
	await expect(courseParser(point, () => {})).rejects.toThrow('ikke en LineString');
});

test('fails if the elevation API fails', async () => {
	vi.stubGlobal('fetch', async () => Response.json({ error: 'closed' }, { status: 500 }));

	await expect(parse(north)).rejects.toThrow('closed');
});

test('fails if elevations are missing for some of the points', async () => {
	vi.stubGlobal('fetch', async () => Response.json({ elevations: [1, 2, 3] }));

	await expect(parse(north)).rejects.toThrow('Modtog 3 højder');
});

test('includes small ditches in the elevation gain', async () => {
	// A 3 m wide and 1 m deep ditch, 500 m along the route. 1 m is approximately 0.000009 degrees.
	stubElevationApi((_lng, lat) => (Math.abs(lat - 55.7045) < 0.0000135 ? 9 : 10));

	expect((await parse(north)).elevation).toBeCloseTo(1, 5);
});
