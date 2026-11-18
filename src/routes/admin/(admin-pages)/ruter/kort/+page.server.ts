import { getDocuments } from '#lib/server/orderedCollection.ts';
import type { MapLayer } from '#lib/types/maps.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const documents = (await getDocuments('maps')) as (MapLayer & { id: string })[];

	return { listItems: documents };
};
