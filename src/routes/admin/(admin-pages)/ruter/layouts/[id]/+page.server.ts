import { getDocumentById } from '#lib/server/orderedCollection.ts';
import type { Layout } from '#lib/types/layouts.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const layout = (await getDocumentById('layouts', params.id)) as Layout;
	return { id: params.id, layout };
};
