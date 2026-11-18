import { getDocumentById } from '#lib/server/orderedCollection.ts';
import type { MapLayer } from '#lib/types/maps.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const map = (await getDocumentById('maps', params.id)) as MapLayer;
	return { id: params.id, map };
};
