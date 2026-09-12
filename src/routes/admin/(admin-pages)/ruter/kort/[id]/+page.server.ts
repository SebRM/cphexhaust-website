import { getDocumentById } from '$lib/server/orderedCollection';
import type { MapLayer } from '$lib/types/maps';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const map = (await getDocumentById('maps', params.id)) as MapLayer;
	return { id: params.id, map };
};
