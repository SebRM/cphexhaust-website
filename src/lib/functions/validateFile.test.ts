import { expect, test } from 'vitest';
import { MAX_FILE_SIZE, validateFile } from './validateFile';

const file = (name: string, type = '', size = 1) => ({ name, type, size });

test.each([
	[file('6 km.gpx'), '.gpx'],
	[file('RUTE.KML'), '.gpx, .kml'],
	[file('logo.svg', 'image/svg+xml'), 'image/*'],
	[file('Løberen & co #1 (100%).pdf'), undefined],
	[file('stor.pdf', '', MAX_FILE_SIZE), '.pdf']
])('accepts %o for %s', (chosen, accept) => {
	expect(validateFile(chosen, accept)).toBeUndefined();
});

// The accept attribute is only a suggestion, since users can choose to show all files in the file picker.
test.each([
	[file('rute.kmz'), '.kml'],
	[file('kml'), '.kml'],
	[file('logo.pdf', 'application/pdf'), 'image/*']
])('rejects %o for %s', (chosen, accept) => {
	expect(validateFile(chosen, accept)).toMatch('filtype');
});

test('rejects files the server would refuse because of their size', () => {
	expect(validateFile(file('a.pdf', '', MAX_FILE_SIZE + 1))).toMatch('20 MB');
});
