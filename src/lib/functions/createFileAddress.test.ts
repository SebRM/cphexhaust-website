import { expect, test } from 'vitest';
import { createFileAddress } from './createFileAddress';

test('adds a short random ID between the filename and the extension', () => {
	expect(createFileAddress('uploads/', '6 km.gpx')).toMatch(/^uploads\/6 km-[a-z0-9]{6}\.gpx$/);
});

test('only treats the text after the last dot as the extension', () => {
	expect(createFileAddress('uploads/', 'image.t.png')).toMatch(/^uploads\/image\.t-[a-z0-9]{6}\.png$/);
});

test('supports filenames without an extension', () => {
	expect(createFileAddress('uploads/', 'README')).toMatch(/^uploads\/README-[a-z0-9]{6}$/);
});

test('gives files with the same name different addresses', () => {
	const addresses = Array.from({ length: 100 }, () => createFileAddress('uploads/', '6 km.gpx'));
	expect(new Set(addresses).size).toBe(100);
});
