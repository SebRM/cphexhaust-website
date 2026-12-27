import { gunzipSync } from 'node:zlib';
import { expect, test } from 'vitest';
import { compressResponse } from './compressResponse';

const content = JSON.stringify({ data: 'x'.repeat(5000) });

const request = (acceptEncoding?: string) =>
	new Request('https://website.test/', { headers: acceptEncoding ? { 'accept-encoding': acceptEncoding } : {} });

const response = (headers: Record<string, string> = {}, body: string | null = content) =>
	new Response(body, { headers: { 'content-type': 'application/json', ...headers } });

test.each(['application/json', 'text/html', 'text/html; charset=utf-8'])('compresses %s', async (type) => {
	const original = response({ 'content-type': type, 'content-length': String(content.length), etag: '"abc"' });
	const compressed = compressResponse(request('gzip, deflate, br'), original);

	expect(compressed.headers.get('content-encoding')).toBe('gzip');
	expect(compressed.headers.get('vary')).toBe('Accept-Encoding');
	expect(compressed.headers.has('content-length')).toBe(false);
	expect(compressed.headers.get('etag')).toBe('"abc"'); // SvelteKit needs the original value to respond with 304.

	const body = Buffer.from(await compressed.arrayBuffer());
	expect(body.length).toBeLessThan(content.length);
	expect(gunzipSync(body).toString()).toBe(content);
});

test.each([undefined, 'br', 'gzip;q=0', 'gzip; q=0.0'])(
	'does not compress when the browser sends "%s"',
	async (accept) => {
		const result = compressResponse(request(accept), response());

		expect(result.headers.has('content-encoding')).toBe(false);
		expect(result.headers.get('vary')).toBe('Accept-Encoding'); // Caches must still keep the two versions apart.
		expect(await result.text()).toBe(content);
	}
);

test.each([
	['small', response({ 'content-length': '100' })],
	['already compressed', response({ 'content-encoding': 'br' })],
	['bodiless', response({}, null)],
	['image', response({ 'content-type': 'image/png' })]
])('leaves %s responses unchanged', (_, original) => {
	expect(compressResponse(request('gzip'), original)).toBe(original);
});

test('keeps the status and all cookies', () => {
	const original = new Response(content, { status: 404, headers: { 'content-type': 'text/html' } });
	original.headers.append('set-cookie', 'a=1');
	original.headers.append('set-cookie', 'b=2');
	const compressed = compressResponse(request('gzip'), original);

	expect(compressed.status).toBe(404);
	expect(compressed.headers.getSetCookie()).toEqual(['a=1', 'b=2']);
});
