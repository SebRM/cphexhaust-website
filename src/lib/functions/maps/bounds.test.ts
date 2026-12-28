import { describe, expect, test } from 'vitest';
import { boundsHandles, dragHandle, formatBoundsSize, getHandlePosition } from './bounds';
import { isValidBounds, type Bounds } from './tileGrid';

const bounds: Bounds = [12.478, 55.799, 12.527, 55.811];

test('the size is shown in metres', () => {
	expect(formatBoundsSize([0, 0, 0.01, 0.02])).toBe('1112x2224 m');
	// Longitudes are half as far apart at 60 degrees north.
	expect(formatBoundsSize([10, 59.995, 10.01, 60.005])).toBe('556x1112 m');
});

describe('dragHandle', () => {
	test('a corner moves two sides, and a side only moves itself', () => {
		expect(dragHandle(bounds, { x: 1, y: 1 }, 12.53, 55.82)).toEqual([12.478, 55.799, 12.53, 55.82]);
		expect(dragHandle(bounds, { x: -1, y: 0 }, 12.47, 55.9)).toEqual([12.47, 55.799, 12.527, 55.811]);
		expect(dragHandle(bounds, { x: 0, y: -1 }, 13, 55.79)).toEqual([12.478, 55.79, 12.527, 55.811]);
	});

	test('the middle moves the area without changing its size', () => {
		const [lng, lat] = getHandlePosition(bounds, { x: 0, y: 0 });
		expect(dragHandle(bounds, { x: 0, y: 0 }, lng + 0.01, lat - 0.01)).toEqual([12.488, 55.789, 12.537, 55.801]);
	});

	test('a side stops before it reaches the opposite one', () => {
		for (const handle of boundsHandles.filter(({ x, y }) => x || y)) {
			// Far beyond the opposite side
			const result = dragHandle(bounds, handle, 12.5 - handle.x, 55.8 - handle.y);
			expect(isValidBounds(result)).toBe(true);
		}
	});
});
