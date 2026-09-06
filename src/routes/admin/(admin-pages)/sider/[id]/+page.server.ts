import { getDocumentById } from '$lib/server/orderedCollection';
import type { Page } from '$lib/types/pages';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const page = (await getDocumentById('pages', params.id)) as Page;
	return { id: params.id, page };
};
