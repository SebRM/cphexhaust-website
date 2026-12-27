import { expect, test, vi } from 'vitest';
import { handle } from './hooks.server';

const request = async (address: string) => {
	const url = new URL(address);
	const resolve = vi.fn(async () => new Response('page'));
	const event = { url, request: new Request(url), cookies: { get: () => undefined } };
	const response = await handle({ event, resolve } as unknown as Parameters<typeof handle>[0]);
	return { response, resolve };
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
