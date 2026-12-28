import { beforeEach, expect, test } from 'vitest';
import { seed } from '../../tests/fakeFirestore';
import { getRuteviserData } from './ruteviser';

const source = { type: 'raster', tiles: ['https://tiles.test/{z}/{x}/{y}.png'], tileSize: 256 };
const point = { type: 'Feature', geometry: { type: 'Point', coordinates: [12.5, 55.8] } };
const bounds = [12.4, 55.7, 12.6, 55.9];
const all = ['next', 'e2026', 'e2025', 'e2024'];

const createTrack = (...coordinates: number[][]) =>
	JSON.stringify({ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates } });
const track = createTrack([12.5, 55.8], [12.6, 55.85], [12.55, 55.9]);

beforeEach(() => {
	seed('general', { latest: { activeEditionId: 'next' } });
	seed('editions', {
		e2024: { order: 300, name: '2024', bounds: null },
		e2025: { order: 200, name: '2025', bounds },
		e2026: { order: 100, name: '2026', bounds },
		next: { order: 0, name: '2027', bounds }
	});
	seed('courses', {
		new21: { order: 100, name: '21 km', editionIds: ['e2026'], distance: 21_000, displayTrack: track },
		new6: { order: 200, name: '6 km', editionIds: ['e2025', 'e2026'], distance: 6000 },
		old6: { order: 300, name: '6 km', editionIds: ['e2024'], distance: 6100, displayTrack: track },
		draft: { order: 400, name: '6 km', editionIds: [], distance: 6200 },
		uncalculated: { order: 500, name: '12 km', editionIds: ['next', 'e2026'] }
	});
	seed('maps', {
		newMap: { order: 100, name: 'Orienteringskort', editionIds: ['next', 'e2026'], source },
		osm: { order: 200, name: 'OpenStreetMap', editionIds: all, source },
		empty: { order: 300, name: 'Nyt kort', editionIds: all, source: { ...source, tiles: [] } },
		withFile: {
			order: 400,
			name: 'Fil',
			editionIds: ['e2024'],
			source: { ...source, tiles: [] },
			tileFile: { filename: 'a', address: 'uploads/maps/a.pmtiles', type: '', size: 1 }
		}
	});
	seed('points', {
		parking: { order: 100, ...point, editionIds: all },
		event: { order: 200, ...point, editionIds: ['e2025'] },
		unplaced: { order: 300, ...point, geometry: { type: 'Point', coordinates: [] }, editionIds: all }
	});
});
const ids = (items: { id?: string }[]) => items.map(({ id }) => id);

test('the newest edition with a finished route is shown while the active one has none', async () => {
	const data = await getRuteviserData(all);

	expect(data.editions).toEqual([
		{ id: 'e2026', name: '2026' },
		{ id: 'e2025', name: '2025' },
		{ id: 'e2024', name: '2024' }
	]);
	expect(data.edition).toBe('e2026');
	expect(data.bounds).toEqual(bounds);
	expect(ids(data.courses)).toEqual(['new21', 'new6']);
	expect(data.courses[0]).toMatchObject({ name: '21 km', displayTrack: track });
	expect(ids(data.maps)).toEqual(['newMap', 'osm']);
	expect(ids(data.points)).toEqual(['parking']);
});

test('the active edition is shown first, even if it is not the newest', async () => {
	seed('general', { latest: { activeEditionId: 'e2025' } });
	expect((await getRuteviserData(all)).edition).toBe('e2025');
});

test('another edition only has its own routes, maps and points', async () => {
	const data = await getRuteviserData(all, 'e2024');

	expect(ids(data.courses)).toEqual(['old6']);
	expect(ids(data.maps)).toEqual(['osm', 'withFile']);
	expect(ids(data.points)).toEqual(['parking']);
	expect(ids((await getRuteviserData(all, 'e2025')).points)).toEqual(['parking', 'event']);
});

test('an edition without an area is fitted to its routes', async () => {
	const data = await getRuteviserData(all, 'e2024');
	const expected = [12.49, 55.79, 12.61, 55.91];
	data.bounds?.forEach((value, i) => expect(value).toBeCloseTo(expected[i]));
	expect(data.bounds).toHaveLength(4);
});

test('only the editions chosen in the block can be seen', async () => {
	const data = await getRuteviserData(['e2025', 'e2024', 'deleted'], 'e2026');
	expect(ids(data.editions)).toEqual(['e2025', 'e2024']);
	expect(data.edition).toBe('e2025');
});

test('the default edition is used if the requested one is unavailable', async () => {
	for (const id of ['next', 'deleted', '', null]) expect((await getRuteviserData(all, id)).edition).toBe('e2026');
});

test('nothing is shown when no editions are chosen, or none of them have finished routes and a map', async () => {
	const nothing = { editions: [], courses: [], maps: [], points: [] };
	expect(await getRuteviserData([])).toEqual(nothing);
	expect(await getRuteviserData(['next'])).toEqual(nothing);

	seed('editions', { mapless: { order: 400, name: 'Uden kort', bounds } });
	seed('courses', { course: { order: 600, name: '6 km', editionIds: ['mapless'], distance: 6000 } });
	expect(await getRuteviserData(['mapless'])).toEqual(nothing);
});
