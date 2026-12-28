import { getEditions } from '#lib/server/editions.ts';
import { getDocumentById } from '#lib/server/orderedCollection.ts';
import type { MapLayer } from '#lib/types/maps.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const [map, editions] = await Promise.all([
		getDocumentById('maps', params.id) as Promise<unknown> as Promise<MapLayer>,
		getEditions()
	]);
	return { id: params.id, map, editions };
};
