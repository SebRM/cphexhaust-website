import { expect, test } from 'vitest';
import { formatFileSize, splitFilename } from './filenames';

test.each([
	['6 km.gpx', '6 km', '.gpx'],
	['image.t.png', 'image.t', '.png'],
	['README', 'README', ''],
	['', '', '']
])('splits "%s" into name and extension', (filename, name, extension) => {
	expect(splitFilename(filename)).toEqual({ name, extension });
});

test.each([
	[0, '0 B'],
	[999, '999 B'],
	[1000, '1 kB'],
	[1_234_567, '1,2 MB'],
	[999_999, '1 MB']
])('formats %i bytes as "%s"', (bytes, expected) => {
	expect(formatFileSize(bytes)).toBe(expected);
});
