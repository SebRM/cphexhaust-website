import { beforeEach, expect, test, vi } from 'vitest';
import type { Course } from '#lib/types/courses.js';
import type { FileMetadata } from '#lib/types/fileMetadata.js';
import courseCalculator from './courseCalculator';
import courseParser from './courseParser';
import { clearPendingUploads, isUploadPending } from '../fileUpload';

// Calculating the values is tested in courseParser.test.ts, and generating GPX files requires a browser.
vi.mock('./courseParser', () => ({ default: vi.fn(async () => ({ distance: 1234 })) }));
vi.mock('./toFile', () => ({
	toFile: async (format: string) => new File(['x'], `new.${format}`)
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

beforeEach(() => {
	storedFiles = { [gpx.address]: gpxFile, [kml.address]: kmlFile(placemark) };
	downloads = [];
	clearPendingUploads();
	vi.mocked(courseParser).mockClear();

	// Uploads would fail, since nothing may be uploaded before the user saves.
	vi.stubGlobal('fetch', async (url: string) => {
		const address = new URL(url).pathname.slice(1);
		downloads.push(address);
		return new Response(storedFiles[address], { status: address in storedFiles ? 200 : 404 });
	});
});

const calculate = (files: { gpx?: object; kml?: object }, chosenFile?: File) =>
	courseCalculator({ name: '6 km', ...files } as Course, () => {}, chosenFile);

// New courses have empty objects, older ones may lack the field, and a cleared file field has an empty address.
const missingFiles = [
	['an empty object', {}],
	['undefined', undefined],
	['an empty address', { filename: '', address: '', type: '', size: 0 }]
] as const;

test.each(missingFiles)('uses the GPX file and generates a KML file when KML is %s', async (_, missing) => {
	const course = await calculate({ gpx, kml: missing });

	expect(downloads).toEqual([gpx.address]);
	expect(course.kml).toMatchObject({ filename: 'new.kml', address: expect.stringMatching(/^generated\/courses\//) });
	expect(isUploadPending(course.kml.address)).toBe(true);
	expect(course.gpx).toEqual(gpx);
});

test.each(missingFiles)('uses the KML file and generates a GPX file when GPX is %s', async (_, missing) => {
	const course = await calculate({ gpx: missing, kml });

	expect(downloads).toEqual([kml.address]);
	expect(course.gpx).toMatchObject({ filename: 'new.gpx', address: expect.stringMatching(/^generated\/courses\//) });
	expect(isUploadPending(course.gpx.address)).toBe(true);
	expect(course.kml).toEqual(kml);
});

test.each(missingFiles)('asks for a file when both are %s', async (_, missing) => {
	await expect(calculate({ gpx: missing, kml: missing })).rejects.toThrow('Vælg en GPX- eller KML-fil');
});

test('uses the KML file and generates nothing when both files exist', async () => {
	const course = await calculate({ gpx, kml });

	expect(downloads).toEqual([kml.address]);
	expect(course).toMatchObject({ gpx, kml });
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
	expect(course).toMatchObject({ name: '6 km', distance: 1234 });
});

test.each([
	['Ny rute.GPX', gpxFile, 'gpx', 'kml'],
	['Ny rute.kml', kmlFile(placemark), 'kml', 'gpx']
] as const)('%s replaces both files when it is chosen', async (name, content, format, other) => {
	const course = await calculate({ gpx, kml }, new File([content], name));

	expect(downloads).toEqual([]);
	expect(vi.mocked(courseParser).mock.calls[0][0].geometry).toMatchObject({ type: 'LineString' });
	expect(course[format]).toMatchObject({ filename: name, type: { gpx, kml }[format].type });
	expect(course[other].filename).toBe(`new.${other}`);
	expect(isUploadPending(course.gpx.address) && isUploadPending(course.kml.address)).toBe(true);
});

test('can calculate again before a chosen file has been uploaded', async () => {
	const course = await calculate({}, new File([kmlFile(placemark)], 'a.kml'));
	expect(await calculate(course)).toMatchObject({ kml: course.kml, distance: 1234 });
	expect(downloads).toEqual([]);
});

test('a failed calculation changes nothing', async () => {
	vi.mocked(courseParser).mockRejectedValueOnce(new Error('no elevations'));
	const course = { name: '6 km', gpx, kml: {} } as Course;

	await expect(courseCalculator(course, () => {}, new File([gpxFile], 'b.gpx'))).rejects.toThrow('no elevations');
	expect(course).toEqual({ name: '6 km', gpx, kml: {} });
});

test('fails if the stored file cannot be downloaded', async () => {
	storedFiles = {};
	await expect(calculate({ gpx, kml })).rejects.toThrow();
	expect(courseParser).not.toHaveBeenCalled();
});

test('rejects other types of files', async () => {
	await expect(calculate({}, new File(['x'], 'kort.pdf'))).rejects.toThrow('ikke en GPX- eller KML-fil');
});

test('rejects files with more than one track', async () => {
	storedFiles[kml.address] = kmlFile(`<Document>${placemark}${placemark}</Document>`);
	await expect(calculate({ gpx, kml })).rejects.toThrow('præcis én feature');
});
