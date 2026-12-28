/** Returns the round numbers between min and max to label on an axis. They are always whole numbers, spaced by the
 * smallest of 1, 2, 5, 10, 20, 50... that gives at most maxCount labels. */
export const getAxisTicks = (min: number, max: number, maxCount: number): number[] => {
	if (!Number.isFinite(min) || !Number.isFinite(max) || maxCount < 1) return [];

	for (let magnitude = 1; ; magnitude *= 10) {
		for (const factor of [1, 2, 5]) {
			const step = factor * magnitude;
			const first = Math.ceil(min / step);
			const count = Math.floor(max / step) - first + 1;
			if (count <= maxCount) return Array.from({ length: Math.max(count, 0) }, (_, i) => (first + i) * step);
		}
	}
};
