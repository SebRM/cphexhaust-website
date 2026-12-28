import { expect, test } from 'vitest';
import { uploadSessions } from '../../../../../tests/fakeStorage';
import { POST } from './+server';

const post = (body: object) =>
	POST({
		request: new Request('https://website.test/admin/api/files/upload-session', {
			method: 'POST',
			headers: { origin: 'https://website.test' },
			body: JSON.stringify(body)
		})
	} as Parameters<typeof POST>[0]);

test('creates a session which this website can upload the file to', async () => {
	const response = await post({ address: 'uploads/maps/kort.pmtiles', type: 'application/vnd.pmtiles' });

	expect(await response.json()).toEqual({ url: 'https://storage.test/session/1' });
	expect(uploadSessions).toEqual([
		{
			address: 'uploads/maps/kort.pmtiles',
			origin: 'https://website.test',
			metadata: { contentType: 'application/vnd.pmtiles' }
		}
	]);
});

test('requires an address', async () => {
	expect((await post({})).status).toBe(400);
	expect(uploadSessions).toEqual([]);
});
