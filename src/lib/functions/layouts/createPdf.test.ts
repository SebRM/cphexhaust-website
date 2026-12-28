import { readFile } from 'node:fs/promises';
import { PDFDocument } from '@cantoo/pdf-lib';
import { expect, test } from 'vitest';
import type { PageSize } from '#lib/types/layouts.js';
import type { Shape } from './composePage';
import { writePdf } from './createPdf';
import { fontAddresses } from './fonts';

const getFile = async (address: string) => {
	const file = await readFile(address.startsWith('/src/') ? `.${address}` : `./static${address}`);
	return new Uint8Array(file).buffer;
};
const shapes: Shape[] = [
	{ type: 'rect', x: 0, y: 0, width: 297, height: 60, color: '#ffffff', edge: { color: '#ff6600', width: 1 } },
	{ type: 'line', points: [[0, 0], [10, 10]], color: '#ff0000', width: 1, opacity: 0.7 }, // prettier-ignore
	{ type: 'polygon', points: [[0, 0], [10, 10], [0, 10]], color: '#ff0000', edge: { color: '#ffffff', width: 1 } }, // prettier-ignore
	{ type: 'image', x: 0, y: 0, width: 5, height: 5, address: '/point-icons/p.png' },
	{
		type: 'text',
		x: 10,
		y: 10,
		text: 'Løb på æbleø ÆØÅ',
		align: 'center',
		font: 'barlow-bold',
		size: 5,
		color: '#000000'
	},
	{ type: 'text', x: 10, y: 20, text: '', align: 'right', font: 'roboto-regular', size: 5, color: '#000000' }
];

test.each([
	['a4-landscape', 841.89, 595.28],
	['a3-portrait', 841.89, 1190.55]
] as [PageSize, number, number][])('a PDF of %s has the exact paper size', async (pageSize, width, height) => {
	const bytes = await writePdf({ pageSize, scale: 10_000, center: [12.5, 55.8] }, shapes, '21 km', {
		map: [],
		getFile
	});
	const pdf = await PDFDocument.load(bytes);

	expect(pdf.getPageCount()).toBe(1);
	expect(pdf.getTitle()).toBe('21 km');
	expect(pdf.getPage(0).getWidth()).toBeCloseTo(width, 1);
	expect(pdf.getPage(0).getHeight()).toBeCloseTo(height, 1);
});

test('all fonts have Danish letters', async () => {
	const { create } = await import('@pdf-lib/fontkit').then((module) => module.default as any);
	for (const address of Object.values(fontAddresses)) {
		const font = create(new Uint8Array(await getFile(address)));
		for (const letter of 'æøåÆØÅé–©') expect(font.hasGlyphForCodePoint(letter.codePointAt(0))).toBe(true);
	}
});
