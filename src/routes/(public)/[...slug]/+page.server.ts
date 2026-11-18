import { error } from '@sveltejs/kit';
import { getPageBySlug } from '#lib/server/pages.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const page = await getPageBySlug('/' + params.slug);

	if (!page) error(404, 'Not found');

	return page;
};
