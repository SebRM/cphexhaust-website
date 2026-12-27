import { distance } from '@turf/turf';
import { expect, test } from 'vitest';
import { getAspectRatio } from './helpers';

test.each([[[12.478, 55.799, 12.527, 55.811]], [[-70, -34, -69, -33]]] as [[number, number, number, number]][])(
	'calculates the aspect ratio of %j like Turf',
	(bounds) => {
		const [west, south, east, north] = bounds;
		const expected = distance([west, south], [east, south]) / distance([west, south], [west, north]);

		expect(getAspectRatio(bounds)! / expected).toBeCloseTo(1, 6);
	}
);

test('has no aspect ratio without bounds', () => {
	expect(getAspectRatio(undefined)).toBeUndefined();
});
