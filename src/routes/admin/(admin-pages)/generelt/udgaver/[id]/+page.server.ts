import { error } from '@sveltejs/kit';
import { getDocumentById } from '#lib/server/orderedCollection.ts';
import type { Edition } from '#lib/types/editions.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const edition = (await getDocumentById('editions', params.id)) as Edition | undefined;
	if (!edition) throw error(404, 'Udgaven findes ikke');
	return { id: params.id, edition };
};
