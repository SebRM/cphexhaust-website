import { describe, expect, it } from 'vitest';
import { getAxisTicks } from './getAxisTicks.ts';

describe('getAxisTicks', () => {
	it('adjusts the spacing to the length of the route', () => {
		expect(getAxisTicks(0, 6.1, 13)).toEqual([0, 1, 2, 3, 4, 5, 6]);
		expect(getAxisTicks(0, 21.1, 13)).toEqual([0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20]);
	});

	it('gives round altitudes within the range of the route', () => {
		expect(getAxisTicks(17.74, 51.18, 6)).toEqual([20, 30, 40, 50]);
		expect(getAxisTicks(-3.2, 2.1, 6)).toEqual([-3, -2, -1, 0, 1, 2]);
	});

	it('only gives whole numbers, even on a flat route', () => {
		expect(getAxisTicks(20.2, 21.4, 6)).toEqual([21]);
		expect(getAxisTicks(20.2, 20.4, 6)).toEqual([]);
	});
});
