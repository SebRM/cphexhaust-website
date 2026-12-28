import { beforeEach, expect, test } from 'vitest';
import { count, read, seed } from '../../tests/fakeFirestore';
import { countEditionItems, createEdition, deleteEdition, getEditions } from './editions';

const bounds = [12.4, 55.7, 12.6, 55.9];
const edition = { date: '2026-06-20', startTime: '10:00', sportstiming: '123', bounds };

beforeEach(() => {
	seed('general', { latest: { activeEditionId: 'new' } });
	seed('editions', {
		old: { ...edition, name: '2025', order: 200 },
		new: { ...edition, name: '2026', order: 100 }
	});
	seed('courses', { course: { order: 100, name: '6 km', editionIds: ['new'] } });
	seed('maps', {
		map: { order: 100, name: 'Kort', editionIds: ['old', 'new'] },
		oldMap: { order: 200, name: 'Gammelt kort', editionIds: ['old'] }
	});
	seed('points', {
		point: { order: 100, editionIds: ['new'] },
		unused: { order: 200 }
	});
});

test('a new edition takes over the area, maps and points, but not the routes, date and event ID', async () => {
	const { id } = await createEdition('2027', 'new');

	expect(read('editions', id)).toEqual({
		name: '2027',
		order: 0,
		date: '',
		startTime: '',
		sportstiming: '',
		bounds
	});
	expect((await getEditions()).map(({ name }) => name)).toEqual(['2027', '2026', '2025']);
	expect(read('maps', 'map')?.editionIds).toEqual(['old', 'new', id]);
	expect(read('maps', 'oldMap')?.editionIds).toEqual(['old']);
	expect(read('points', 'point')).toEqual({ order: 100, editionIds: ['new', id] });
	expect(read('points', 'unused')).toEqual({ order: 200 });
	expect(read('courses', 'course')?.editionIds).toEqual(['new']);
});

test('a new edition can also take over the routes', async () => {
	const { id } = await createEdition('Test', 'new', true);
	expect(read('courses', 'course')?.editionIds).toEqual(['new', id]);
});

test('a new edition can be empty', async () => {
	const { id } = await createEdition('Andet løb', undefined, true);

	expect(read('editions', id)).toMatchObject({ name: 'Andet løb', bounds: null });
	expect(await countEditionItems()).toEqual({
		new: { courses: 1, maps: 1, points: 1 },
		old: { courses: 0, maps: 2, points: 0 }
	});
});

test('nothing is created if the edition to copy has been deleted', async () => {
	await expect(createEdition('2027', 'deleted')).rejects.toThrow('findes ikke');
	expect(count('editions')).toBe(2);
});

test('items are kept when their edition is deleted', async () => {
	await deleteEdition('old');

	expect(read('editions', 'old')).toBeUndefined();
	expect(read('maps', 'map')?.editionIds).toEqual(['new']);
	expect(read('maps', 'oldMap')).toMatchObject({ name: 'Gammelt kort', editionIds: [] });
	expect(read('points', 'point')?.editionIds).toEqual(['new']);
});

test('the active edition cannot be deleted', async () => {
	await expect(deleteEdition('new')).rejects.toThrow('aktive');
	expect(read('editions', 'new')).toBeDefined();
	expect(read('maps', 'map')?.editionIds).toEqual(['old', 'new']);
});
