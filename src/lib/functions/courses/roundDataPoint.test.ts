import { expect, test } from 'vitest';
import { roundDataPoint } from './roundDataPoint';

test('rounds each value to what is relevant for display', () => {
	expect(roundDataPoint([12.5103974542401, 55.80589465381581, 34.841766, 4.916750612226652])).toEqual([
		12.510397, 55.805895, 34.84, 4.9
	]);
});

test('does not change points that are already rounded', () => {
	const rounded = [12.510397, 55.805895, 34.84, 4.9];
	expect(roundDataPoint(rounded)).toEqual(rounded);
});
