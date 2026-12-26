import { expect, test, vi } from 'vitest';
import { saveData } from './saveData';

const respondWith = (body: string, status: number) => {
	const fetch = vi.fn(async (_url: string, _init: RequestInit) => new Response(body, { status }));
	vi.stubGlobal('fetch', fetch);
	return fetch;
};

test('sends the data as JSON', async () => {
	const fetch = respondWith('{"success":true}', 200);

	await saveData('/admin/api/maps/1', { name: 'Kort' });

	const [url, init] = fetch.mock.calls[0];
	expect(url).toBe('/admin/api/maps/1');
	expect(init.method).toBe('PUT');
	expect(JSON.parse(init.body as string)).toEqual({ name: 'Kort' });
});

// hooks.server.ts responds with plain text, not JSON.
test.each([
	[401, 'Unauthorized'],
	[403, 'Forbidden']
])('tells the user to log in again on status %i', async (status, body) => {
	respondWith(body, status);
	await expect(saveData('/admin/api/maps/1', {})).rejects.toThrow('Din session er udløbet');
});

test.each(['{"error":"Forkert data"}', '{"message":"Forkert data"}'])('throws the message from %s', async (body) => {
	respondWith(body, 400);
	await expect(saveData('/admin/api/maps/1', {})).rejects.toThrow('Forkert data');
});

test('throws the status code if the response is not JSON', async () => {
	respondWith('<html></html>', 500);
	await expect(saveData('/admin/api/maps/1', {})).rejects.toThrow('500');
});

test('throws if the network request fails', async () => {
	vi.stubGlobal('fetch', async () => {
		throw new TypeError('Failed to fetch');
	});
	await expect(saveData('/admin/api/maps/1', {})).rejects.toThrow('Failed to fetch');
});
