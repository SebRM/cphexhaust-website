import type { Box, LayoutElement } from '#lib/types/layouts.js';

const MIN_SIZE = 1;
const round = (value: number) => Math.round(value * 10) / 10; // 0.1 mm

/** A corner or side to resize an element with. -1 is left or top, 1 is right or bottom, and 0 is the middle. */
export interface ResizeHandle {
	x: -1 | 0 | 1;
	y: -1 | 0 | 1;
}
export const resizeHandles = ([-1, 0, 1] as const)
	.flatMap((y) => ([-1, 0, 1] as const).map((x): ResizeHandle => ({ x, y })))
	.filter(({ x, y }) => x || y);

/** Positions in mm that elements snap to when they are dragged. */
export interface SnapLines {
	x: number[];
	y: number[];
}

export const getSnapLines = (page: { width: number; height: number }, others: Box[]): SnapLines => {
	const boxes = [{ x: 0, y: 0, ...page }, ...others];
	return {
		x: boxes.flatMap(({ x, width }) => [x, x + width / 2, x + width]),
		y: boxes.flatMap(({ y, height }) => [y, y + height / 2, y + height])
	};
};

/** For the corners of polygons. They shouldn't snap to the middle of anything while the user follows a line on the map. */
export const getEdgeLines = (page: { width: number; height: number }, others: Box[]): SnapLines => {
	const boxes = [{ x: 0, y: 0, ...page }, ...others];
	return { x: boxes.flatMap(({ x, width }) => [x, x + width]), y: boxes.flatMap(({ y, height }) => [y, y + height]) };
};

/** The smallest move that puts one of the positions on a line, if one is near enough. */
const findSnap = (positions: number[], lines: number[], distance: number) => {
	let best: { move: number; line: number } | undefined;
	for (const position of positions) {
		for (const line of lines) {
			const move = line - position;
			if (Math.abs(move) <= Math.abs(best?.move ?? distance)) best = { move, line };
		}
	}
	return best;
};

export interface DragResult {
	box: Box;
	guides: { x?: number; y?: number }; // The lines it snapped to
}

export const moveBox = (box: Box, dx: number, dy: number, lines: SnapLines, distance: number): DragResult => {
	const [x, y] = [box.x + dx, box.y + dy];
	const snapX = findSnap([x, x + box.width / 2, x + box.width], lines.x, distance);
	const snapY = findSnap([y, y + box.height / 2, y + box.height], lines.y, distance);
	return {
		box: { ...box, x: round(x + (snapX?.move ?? 0)), y: round(y + (snapY?.move ?? 0)) },
		guides: { x: snapX?.line, y: snapY?.line }
	};
};

/** Moves one or two sides of the box, while the others stay where they are. */
export const resizeBox = (
	box: Box,
	handle: ResizeHandle,
	dx: number,
	dy: number,
	lines: SnapLines,
	distance: number
): DragResult => {
	const resize = (side: -1 | 0 | 1, start: number, size: number, move: number, lines: number[]) => {
		if (!side) return { start, size };
		const end = start + size;
		const dragged = (side < 0 ? start : end) + move;
		const snap = findSnap([dragged], lines, distance);
		const position = snap?.line ?? dragged;
		return side < 0
			? {
					start: round(Math.min(position, end - MIN_SIZE)),
					size: round(Math.max(end - position, MIN_SIZE)),
					line: snap?.line
				}
			: { start, size: round(Math.max(position - start, MIN_SIZE)), line: snap?.line };
	};
	const x = resize(handle.x, box.x, box.width, dx, lines.x);
	const y = resize(handle.y, box.y, box.height, dy, lines.y);
	return {
		box: { ...box, x: x.start, width: x.size, y: y.start, height: y.size },
		guides: { x: x.line, y: y.line }
	};
};

export const createElementId = () => Math.random().toString(36).slice(2, 10);

/** Moves an element forwards (1) or backwards (-1) among the others. */
export const changeStacking = (elements: LayoutElement[], id: string, direction: 1 | -1) => {
	const from = elements.findIndex((element) => element.id === id);
	const to = from + direction;
	if (from < 0 || to < 0 || to >= elements.length) return elements;
	const result = [...elements];
	[result[from], result[to]] = [result[to], result[from]];
	return result;
};
