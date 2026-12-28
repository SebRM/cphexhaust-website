import { beforeEach, describe, expect, test, vi } from 'vitest';
import { clearPendingUploads, createFileSaver, isUploadPending, queueUpload, uploadFile } from './fileUpload';
import { MAX_FILE_SIZE } from './validateFile';

// Records the order in which things happen.
let events: string[];
let uploadedTypes: string[];
// Requests to these addresses fail.
let failing: Set<string>;

const save = async () => {
	events.push('save');
};
const failingSave = async () => {
	throw new Error('session expired');
};

const stored = (name: string) => ({ filename: name, address: `uploads/${name}`, type: 'application/pdf', size: 1 });
const pdf = (name: string) => new File(['content'], name, { type: 'application/pdf' });
const empty = { filename: '', address: '', type: '', size: 0 };

beforeEach(() => {
	events = [];
	uploadedTypes = [];
	failing = new Set();
	clearPendingUploads();

	vi.stubGlobal('fetch', async (_url: string, { method, body }: { method: string; body: FormData | string }) => {
		const address = body instanceof FormData ? String(body.get('address')) : JSON.parse(body).address;

		// Files take a moment to upload, so the test fails if the save doesn't wait for them.
		await new Promise((resolve) => setTimeout(resolve, 2));
		if (failing.has(address)) throw new Error('offline');

		if (body instanceof FormData) uploadedTypes.push((body.get('file') as File).type);
		events.push(`${method} ${address}`);
		return new Response('{}');
	});
});

describe('queueUpload', () => {
	test('returns metadata for the file', () => {
		const file = queueUpload(pdf('new.pdf'), 'uploads/');
		expect(file).toMatchObject({ filename: 'new.pdf', type: 'application/pdf', size: 7 });
		expect(file.address).toMatch(/^uploads\/new-[a-z0-9]{6}\.pdf$/);
	});

	test.each([
		['route.gpx', '', 'application/gpx+xml'],
		['ROUTE.GPX', 'application/octet-stream', 'application/gpx+xml'],
		['route.kml', 'text/xml', 'application/vnd.google-earth.kml+xml'],
		['logo.png', 'image/png', 'image/png'],
		['unknown', '', '']
	])('%s with browser type "%s" is stored as "%s"', async (name, browserType, expected) => {
		const file = queueUpload(new File(['content'], name, { type: browserType }), 'uploads/');
		expect(file.type).toBe(expected);

		await createFileSaver({})({ file }, save);
		expect(uploadedTypes).toEqual([expected]);
	});

	test('an upload is pending until it succeeds or is cleared', async () => {
		const file = queueUpload(pdf('a.pdf'), 'uploads/');
		const saveWithFiles = createFileSaver({});

		failing.add(file.address);
		await expect(saveWithFiles({ file }, save)).rejects.toThrow('offline');
		expect(isUploadPending(file.address)).toBe(true);

		failing.clear();
		await saveWithFiles({ file }, save);
		expect(isUploadPending(file.address)).toBe(false);

		const cleared = queueUpload(pdf('b.pdf'), 'uploads/');
		clearPendingUploads();
		expect(isUploadPending(cleared.address)).toBe(false);
	});
});

describe('saving', () => {
	test('uploads the new file, then saves, then deletes the replaced file', async () => {
		const saveWithFiles = createFileSaver({ file: stored('old.pdf') });
		const file = queueUpload(pdf('new.pdf'), 'uploads/');

		await saveWithFiles({ file }, save);
		expect(events).toEqual([`POST ${file.address}`, 'save', 'DELETE uploads/old.pdf']);
	});

	test('does each thing only once', async () => {
		const saveWithFiles = createFileSaver({ file: stored('old.pdf') });
		const file = queueUpload(pdf('new.pdf'), 'uploads/');
		await saveWithFiles({ file }, save);
		events = [];

		await saveWithFiles({ file }, save);
		expect(events).toEqual(['save']);
	});

	test('only uploads the last file if it is replaced twice, and still deletes the original', async () => {
		const saveWithFiles = createFileSaver({ file: stored('old.pdf') });
		const first = queueUpload(pdf('first.pdf'), 'uploads/');
		const second = queueUpload(pdf('second.pdf'), 'uploads/');

		await saveWithFiles({ file: second }, save);
		expect(events).toEqual([`POST ${second.address}`, 'save', 'DELETE uploads/old.pdf']);
		expect(isUploadPending(first.address)).toBe(false);
	});

	test('deletes a file that has been removed, or whose parent has', async () => {
		const saveWithFiles = createFileSaver({
			pdf: stored('a.pdf'),
			sponsors: [{ logo: stored('b.png') }, { logo: stored('c.png') }]
		});

		await saveWithFiles({ pdf: empty, sponsors: [{ logo: stored('c.png') }] }, save);
		expect(events[0]).toBe('save');
		expect(events.slice(1).sort()).toEqual(['DELETE uploads/a.pdf', 'DELETE uploads/b.png']);
	});

	test('keeps files that are moved, renamed or still used elsewhere', async () => {
		const [a, b] = [stored('a.png'), stored('b.png')];
		const saveWithFiles = createFileSaver({ logos: [a, b, a] });

		await saveWithFiles({ logos: [{ ...b, filename: 'renamed.png' }, a] }, save);
		expect(events).toEqual(['save']);
	});

	test('deletes files uploaded or added by a previous save', async () => {
		const saveWithFiles = createFileSaver({});
		const uploaded = queueUpload(pdf('new.pdf'), 'uploads/');
		// Files generated by the course calculation are uploaded without being queued.
		await saveWithFiles({ files: [uploaded, stored('generated.kml')] }, save);
		events = [];

		await saveWithFiles({ files: [] }, save);
		expect(events[0]).toBe('save');
		expect(events.slice(1).sort()).toEqual([`DELETE uploads/generated.kml`, `DELETE ${uploaded.address}`]);
	});

	test('does not save or delete anything if an upload fails, and only retries the failed upload', async () => {
		const saveWithFiles = createFileSaver({ file: stored('old.pdf') });
		const a = queueUpload(pdf('a.pdf'), 'uploads/');
		const b = queueUpload(pdf('b.pdf'), 'uploads/');

		failing.add(b.address);
		await expect(saveWithFiles({ files: [a, b] }, save)).rejects.toThrow('offline');
		expect(events).toEqual([`POST ${a.address}`]);

		failing.clear();
		await saveWithFiles({ files: [a, b] }, save);
		expect(events).toEqual([`POST ${a.address}`, `POST ${b.address}`, 'save', 'DELETE uploads/old.pdf']);
	});

	test('keeps old files if saving fails, and deletes them when a retry succeeds', async () => {
		const saveWithFiles = createFileSaver({ file: stored('old.pdf') });

		await expect(saveWithFiles({ file: empty }, failingSave)).rejects.toThrow('session expired');
		expect(events).toEqual([]);

		await saveWithFiles({ file: empty }, save);
		expect(events).toEqual(['save', 'DELETE uploads/old.pdf']);
	});

	test('deletes files uploaded by a failed save if they are removed before the retry', async () => {
		const saveWithFiles = createFileSaver({});
		const file = queueUpload(pdf('new.pdf'), 'uploads/');
		await expect(saveWithFiles({ file }, failingSave)).rejects.toThrow('session expired');

		await saveWithFiles({ file: empty }, save);
		expect(events).toEqual([`POST ${file.address}`, 'save', `DELETE ${file.address}`]);
	});

	test('leaves files that are replaced during a save for the next save', async () => {
		const old = stored('old.pdf');
		const saveWithFiles = createFileSaver({ file: old });

		let file = old;
		await saveWithFiles({ file: old }, async () => {
			await save();
			file = queueUpload(pdf('new.pdf'), 'uploads/');
		});
		expect(events).toEqual(['save']);

		await saveWithFiles({ file }, save);
		expect(events).toEqual(['save', `POST ${file.address}`, 'save', 'DELETE uploads/old.pdf']);
	});

	test('does not fail if an old file cannot be deleted', async () => {
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		failing.add('uploads/old.pdf');

		await expect(createFileSaver({ file: stored('old.pdf') })({ file: empty }, save)).resolves.toBeUndefined();
		expect(consoleError).toHaveBeenCalled();
		consoleError.mockRestore();
	});
});

describe('uploadFile', () => {
	const large = new File([new Uint8Array(MAX_FILE_SIZE + 1)], 'kort.pmtiles', { type: 'application/vnd.pmtiles' });

	test('files that are too large for our server are uploaded directly to storage', async () => {
		const requests: { url: string; method: string; body: unknown }[] = [];
		vi.stubGlobal('fetch', async (url: string, { method, body }: { method: string; body: unknown }) => {
			requests.push({ url, method, body });
			return Response.json({ url: 'https://storage.test/session' });
		});

		await uploadFile('uploads/maps/kort.pmtiles', large);

		expect(requests).toEqual([
			{
				url: '/admin/api/files/upload-session',
				method: 'POST',
				body: JSON.stringify({ address: 'uploads/maps/kort.pmtiles', type: 'application/vnd.pmtiles' })
			},
			{ url: 'https://storage.test/session', method: 'PUT', body: large }
		]);
	});

	test('it fails if storage rejects a large file', async () => {
		vi.stubGlobal('fetch', async (_url: string, { method }: { method: string }) =>
			method === 'PUT' ? new Response('', { status: 503 }) : Response.json({ url: 'https://storage.test/session' })
		);

		await expect(uploadFile('uploads/maps/kort.pmtiles', large)).rejects.toThrow('503');
	});
});
