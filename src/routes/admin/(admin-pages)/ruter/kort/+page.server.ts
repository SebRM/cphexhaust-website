import { getDocuments } from '$lib/server/orderedCollection';
import type { MapLayer } from '$lib/types/maps';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const documents = (await getDocuments('maps')) as (MapLayer & { id: string })[];

	return { listItems: documents };
};
