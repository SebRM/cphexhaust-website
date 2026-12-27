import { expect, test } from 'vitest';
import { seed } from '../../tests/fakeFirestore';
import { createSitemap } from './sitemap';

test('lists the pages in the navigation with their official addresses', async () => {
	seed('pages', {
		info: { title: 'Information', slug: '/info', nav: true, order: 200 },
		front: { title: 'Hjem', slug: '/', nav: true, order: 100 },
		draft: { title: 'Kladde', slug: '/kladde', nav: false, order: 300 }
	});

	const addresses = [...(await createSitemap()).matchAll(/<loc>(.*?)<\/loc>/g)].map((match) => match[1]);
	expect(addresses).toEqual(['https://cphexhausttrail.dk/', 'https://cphexhausttrail.dk/info']);
});

test('escapes special characters in addresses', async () => {
	seed('pages', { page: { title: 'Løb', slug: '/løb&ruter', nav: true, order: 100 } });

	expect(await createSitemap()).toContain('<loc>https://cphexhausttrail.dk/l%C3%B8b&amp;ruter</loc>');
});
