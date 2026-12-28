import { expect, test } from 'vitest';
import { formatEditions, isInEdition, matchesEditionFilter } from './editions';

const createEdition = (id: string) => ({ id, name: `Løb ${id}`, date: '', startTime: '', sportstiming: '' });
const editions = ['c', 'b', 'a'].map(createEdition);

test('items are only in their own editions', () => {
	expect(isInEdition({ editionIds: ['a', 'b'] }, 'a')).toBe(true);
	expect(isInEdition({ editionIds: ['a', 'b'] }, 'c')).toBe(false);
	expect(isInEdition({}, 'a')).toBe(false);
	expect(isInEdition({ editionIds: ['a'] }, undefined)).toBe(false);
});

test.each([
	[['a'], 'Løb a'],
	[['a', 'c'], 'Løb c, Løb a'],
	[['a', 'b', 'c'], 'Alle'],
	[['b', 'deleted'], 'Løb b'],
	[['deleted'], ''],
	[[], ''],
	[undefined, '']
])('the editions %j are shown as "%s"', (editionIds, expected) => {
	expect(formatEditions({ editionIds }, editions)).toBe(expected);
});

test('the only edition is shown with its name', () => {
	expect(formatEditions({ editionIds: ['a'] }, [createEdition('a')])).toBe('Løb a');
});

test('a filtered list shows the chosen edition and items without one', () => {
	const isShown = (editionIds: string[] | undefined, filter = 'a') =>
		matchesEditionFilter({ editionIds }, filter, editions);

	expect(isShown(['a', 'b'])).toBe(true);
	expect(isShown(['b'])).toBe(false);
	expect(isShown([])).toBe(true);
	expect(isShown(undefined)).toBe(true);
	expect(isShown(['deleted'])).toBe(true);

	// Everything is shown without a filter, or if the edition has been deleted.
	expect(isShown(['b'], '')).toBe(true);
	expect(isShown(['b'], 'deleted')).toBe(true);
});
