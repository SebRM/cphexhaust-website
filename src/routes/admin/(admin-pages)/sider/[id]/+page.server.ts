import { getPageById } from '$lib/server/pages';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const page = await getPageById(params.id);
	return { id: params.id, page };
};
