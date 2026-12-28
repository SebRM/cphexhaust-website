import { expect, test } from 'vitest';
import { formatPosition, isValidPosition, parsePosition, roundPosition } from './position';

test('positions are written with latitude first and stored with longitude first', () => {
	expect(formatPosition([12.5, 55.8])).toBe('55.8, 12.5');
	expect(parsePosition('55.8, 12.5')).toEqual([12.5, 55.8]);
	expect(parsePosition(' 55.8,12.5 ')).toEqual([12.5, 55.8]);
});

test.each(['', '55.8', '55.8,', '55.8, x', '95, 12', '55, 190', '55, 12, 3'])('"%s" is not a position', (text) => {
	expect(parsePosition(text)).toBeUndefined();
});

test('new points have no position yet', () => {
	expect(isValidPosition([])).toBe(false);
	expect(isValidPosition(undefined)).toBe(false);
	expect(isValidPosition([12.5, 55.8])).toBe(true);
});

test('positions are rounded to about 0.1 metres', () => {
	expect(roundPosition([12.50000049, 55.80000051])).toEqual([12.5, 55.800001]);
});
