// The arrows that show the direction of a route on maps, in pixels from their middle. They point up.
const arrow: [x: number, y: number][] = [
	[0, -6.5],
	[6, 5.5],
	[0, 2.5],
	[-6, 5.5]
];
const PAIR_OFFSET = 10;

export const directionArrow = { color: '#c00000', edgeColor: '#ffffff', edgeWidth: 3 };

/** One arrow, or a pair that points in both directions. */
export const getArrowPolygons = (pair: boolean) => {
	if (!pair) return [arrow];
	const upper = arrow.map(([x, y]): [number, number] => [x, y - PAIR_OFFSET]);
	return [upper, upper.map(([x, y]): [number, number] => [x, -y])];
};
