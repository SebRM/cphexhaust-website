import { expect, test } from 'vitest';
import type { LayoutElement } from '#lib/types/layouts.js';
import { changeStacking, getSnapLines, moveBox, resizeBox } from './editElements';

const page = { width: 297, height: 210 };
const box = { x: 50, y: 50, width: 40, height: 20 };
const none = { x: [], y: [] };

test('elements snap to the page and to each other', () => {
	const lines = getSnapLines(page, [{ x: 100, y: 120, width: 30, height: 10 }]);
	expect(moveBox(box, -49.2, 0, lines, 1.5)).toEqual({ box: { ...box, x: 0 }, guides: { x: 0, y: undefined } });
	expect(moveBox(box, 78, 0, lines, 1.5).box.x).toBe(128.5); // The middle of the page
	expect(moveBox(box, 9, 0, lines, 1.5).box.x).toBe(60); // Its right side to the left side of the other
	expect(moveBox(box, 20, 0, lines, 1.5).box.x).toBe(70);
});

test('resizing keeps the opposite side in place', () => {
	expect(resizeBox(box, { x: -1, y: 0 }, 10, 99, none, 1.5).box).toEqual({ ...box, x: 60, width: 30 });
	expect(resizeBox(box, { x: 1, y: 1 }, 5.04, 5, none, 1.5).box).toEqual({ ...box, width: 45, height: 25 });
});

test('elements cannot be turned inside out', () => {
	expect(resizeBox(box, { x: -1, y: -1 }, 100, 100, none, 1.5).box).toEqual({ x: 89, y: 69, width: 1, height: 1 });
	expect(resizeBox(box, { x: 1, y: 1 }, -100, -100, none, 1.5).box).toEqual({ ...box, width: 1, height: 1 });
});

test('elements can be moved forwards and backwards', () => {
	const elements = ['a', 'b', 'c'].map((id) => ({ id })) as LayoutElement[];
	const ids = (list: LayoutElement[]) => list.map(({ id }) => id).join('');
	expect(ids(changeStacking(elements, 'a', 1))).toBe('bac');
	expect(ids(changeStacking(elements, 'a', -1))).toBe('abc');
	expect(ids(changeStacking(elements, 'c', 1))).toBe('abc');
});
