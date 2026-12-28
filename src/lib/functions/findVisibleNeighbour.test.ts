import { expect, test } from 'vitest';
import { findVisibleNeighbour } from './findVisibleNeighbour';

const isVisible = (item: string) => item !== 'hidden';

test('hidden items are skipped when an item is moved in a filtered list', () => {
	const items = ['a', 'hidden', 'hidden', 'b', 'c'];
	expect(findVisibleNeighbour(items, 0, 'down', isVisible)).toBe(3);
	expect(findVisibleNeighbour(items, 3, 'up', isVisible)).toBe(0);
	expect(findVisibleNeighbour(items, 3, 'down', isVisible)).toBe(4);
});

test('the first and last visible items stay where they are', () => {
	const items = ['hidden', 'a', 'b', 'hidden'];
	expect(findVisibleNeighbour(items, 1, 'up', isVisible)).toBe(-1);
	expect(findVisibleNeighbour(items, 2, 'down', isVisible)).toBe(-1);
});
