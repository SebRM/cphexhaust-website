import { beforeEach, expect, test, vi } from 'vitest';
import type { Course } from '#lib/types/courses.js';
import type { FileMetadata } from '#lib/types/fileMetadata.js';
import courseCalculator from './courseCalculator';
import courseParser from './courseParser';

// Calculating the values is tested in courseParser.test.ts, and generating GPX files requires a browser.
vi.mock('./courseParser', () => ({ default: vi.fn(async () => ({ distance: 1234 })) }));
vi.mock('./toFile', () => ({
	toFile: async (format: string) => ({
		metadata: { address: `generated/new.${format}`, filename: `new.${format}`, type: '', size: 1 },
		file: new File(['x'], `new.${format}`)
	})
}));

const gpx: FileMetadata = { filename: 'a.gpx', address: 'uploads/a.gpx', type: 'application/gpx+xml', size: 1 };
const kml: FileMetadata = {
	filename: 'a.kml',
	address: 'uploads/a.kml',
	type: 'application/vnd.google-earth.kml+xml',
	size: 1
};

const placemark = '<Placemark><LineString><coordinates>12.5,55.7 12.6,55.8</coordinates></LineString></Placemark>';
const kmlFile = (placemarks: string) => `<kml xmlns="http://www.opengis.net/kml/2.2">${placemarks}</kml>`;
const gpxFile = `<gpx xmlns="http://www.topografix.com/GPX/1/1"><trk><trkseg>
	<trkpt lat="55.7" lon="12.5"/><trkpt lat="55.8" lon="12.6"/>
</trkseg></trk></gpx>`;

let storedFiles: Record<string, string>;
let downloads: string[];
let uploads: string[];
let uploadStatus: number;

beforeEach(() => {
	storedFiles = { [gpx.address]: gpxFile, [kml.address]: kmlFile(placemark) };
	downloads = [];
	uploads = [];
	uploadStatus = 200;
	vi.mocked(courseParser).mockClear();

	vi.stubGlobal('fetch', async (url: string, init?: RequestInit) => {
		if (url === '/admin/api/files') {
			uploads.push((init!.body as FormData).get('address') as string);
			return Response.json({ error: 'upload failed' }, { status: uploadStatus });
		}

		const address = new URL(url).pathname.slice(1);
		downloads.push(address);
		return new Response(storedFiles[address]);
	});
});

const calculate = (files: { gpx?: object; kml?: object }) =>
	courseCalculator({ name: '6 km', year: 2026, ...files } as Course, () => {});

// New courses have empty objects, older ones may lack the field, and a cleared file field has an empty address.
const missingFiles = [
	['an empty object', {}],
	['undefined', undefined],
	['an empty address', { filename: '', address: '', type: '', size: 0 }]
] as const;

test.each(missingFiles)('uses the GPX file and generates a KML file when KML is %s', async (_, missing) => {
	const course = await calculate({ gpx, kml: missing });

	expect(downloads).toEqual([gpx.address]);
	expect(uploads).toEqual(['generated/new.kml']);
	expect(course.kml.address).toBe('generated/new.kml');
	expect(course.gpx).toEqual(gpx);
});

test.each(missingFiles)('uses the KML file and generates a GPX file when GPX is %s', async (_, missing) => {
	const course = await calculate({ gpx: missing, kml });

	expect(downloads).toEqual([kml.address]);
	expect(uploads).toEqual(['generated/new.gpx']);
	expect(course.gpx.address).toBe('generated/new.gpx');
	expect(course.kml).toEqual(kml);
});

test.each(missingFiles)('asks for a file when both are %s', async (_, missing) => {
	await expect(calculate({ gpx: missing, kml: missing })).rejects.toThrow('Upload en fil');
});

test('uses the KML file and generates nothing when both files exist', async () => {
	await calculate({ gpx, kml });

	expect(downloads).toEqual([kml.address]);
	expect(uploads).toEqual([]);
});

test('passes on the track and adds the calculated values to the course', async () => {
	const course = await calculate({ gpx, kml });

	expect(vi.mocked(courseParser).mock.calls[0][0].geometry).toMatchObject({
		type: 'LineString',
		coordinates: [
			[12.5, 55.7],
			[12.6, 55.8]
		]
	});
	expect(course).toMatchObject({ name: '6 km', year: 2026, distance: 1234 });
});

test('fails without changing the course if a generated file cannot be uploaded', async () => {
	uploadStatus = 500;
	const course = { name: '6 km', gpx, kml: {} } as Course;

	await expect(courseCalculator(course, () => {})).rejects.toThrow('upload failed');
	expect(course.kml).toEqual({});
});

test('rejects files with more than one track', async () => {
	storedFiles[kml.address] = kmlFile(`<Document>${placemark}${placemark}</Document>`);
	await expect(calculate({ gpx, kml })).rejects.toThrow('præcis én feature');
});
