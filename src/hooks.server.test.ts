import { expect, test, vi } from 'vitest';
import { createSession } from '#lib/server/adminAuth.ts';
import { handle } from './hooks.server';

const request = async (address: string, routeId: string | null = '/(public)/[...slug]', session?: string) => {
	const url = new URL(address, 'https://cphexhausttrail.dk');
	const resolve = vi.fn(async () => new Response('page'));
	const event = { url, route: { id: routeId }, request: new Request(url), cookies: { get: () => session } };
	const response = await handle({ event, resolve } as unknown as Parameters<typeof handle>[0]);
	return { response, resolve, isResolved: resolve.mock.calls.length > 0 };
};

test.each([
	['https://www.cphexhausttrail.dk/', 'https://cphexhausttrail.dk/'],
	['https://www.cphexhausttrail.dk/info?a=1&b=2', 'https://cphexhausttrail.dk/info?a=1&b=2'],
	['https://www.cphexhausttrail.dk//other.test', 'https://cphexhausttrail.dk//other.test']
])('redirects %s to %s', async (from, to) => {
	const { response, resolve } = await request(from);

	expect(response.status).toBe(308);
	expect(response.headers.get('location')).toBe(to);
	expect(resolve).not.toHaveBeenCalled();
});

test.each([
	'https://cphexhausttrail.dk/info',
	'https://candidate---cet-website.run.app/info',
	'http://localhost:5173/info'
])('does not redirect %s', async (address) => {
	const { response } = await request(address);

	expect(response.status).toBe(200);
	expect(await response.text()).toBe('page');
});

const API = '/admin/api/[collection]/[id]';
const PAGE = '/admin/(admin-pages)/generelt';

test.each(['/admin/api/courses/1', '/%61dmin/api/courses/1', '/admin/%61pi/courses/1'])(
	'the admin API cannot be used without logging in, however the address %s is written',
	async (path) => {
		const { response, isResolved } = await request(path, API);
		expect(response.status).toBe(401);
		expect(isResolved).toBe(false);
	}
);

test.each([
	'/admin/generelt',
	'/%61dmin/generelt',
	// Asks for the data of the page without the layout, so nothing in the layout can protect it.
	'/admin/generelt/__data.json?x-sveltekit-invalidated=001'
])('no admin page data is loaded for %s without logging in', async (path) => {
	const { response, isResolved } = await request(path, PAGE);
	expect(response.status).toBe(303);
	expect(response.headers.get('location')).toBe('/admin');
	expect(isResolved).toBe(false);
});

test('an unknown session is refused', async () => {
	expect((await request('/admin/api/courses/1', API, 'unknown')).response.status).toBe(403);
	expect((await request('/admin/generelt', PAGE, 'unknown')).response.status).toBe(303);
});

test('everything in the admin panel works after logging in', async () => {
	const session = await createSession('browser', '127.0.0.1');
	expect((await request('/admin/api/courses/1', API, session)).isResolved).toBe(true);
	expect((await request('/admin/generelt', PAGE, session)).isResolved).toBe(true);
});

test('the login page, public pages and unknown addresses need no login', async () => {
	expect((await request('/admin', '/admin')).isResolved).toBe(true);
	expect((await request('/ruter', '/(public)/[...slug]')).isResolved).toBe(true);
	expect((await request('/admin/unknown/address', null)).isResolved).toBe(true);
});
