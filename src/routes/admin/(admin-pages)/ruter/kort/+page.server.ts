import { formatEditions } from '#lib/functions/editions.ts';
import { getEditions } from '#lib/server/editions.ts';
import { getDocuments } from '#lib/server/orderedCollection.ts';
import type { MapLayer } from '#lib/types/maps.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [documents, editions] = await Promise.all([
		getDocuments('maps') as Promise<(MapLayer & { id: string })[]>,
		getEditions()
	]);

	return {
		editions,
		listItems: documents.map((document) => ({ ...document, editionsText: formatEditions(document, editions) }))
	};
};
