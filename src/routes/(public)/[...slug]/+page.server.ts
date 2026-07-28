import { getPageBySlug } from '$lib/server/pages';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const page = await getPageBySlug('/' + params.slug);

	return page;
};
