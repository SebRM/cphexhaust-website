import { formatEditions } from '#lib/functions/editions.ts';
import { getEditions } from '#lib/server/editions.ts';
import { getDocuments } from '#lib/server/orderedCollection.ts';
import type { PageServerLoad } from './$types';
import type { Point } from '#lib/types/points.js';

export const load: PageServerLoad = async () => {
	const [documents, editions] = await Promise.all([
		getDocuments('points') as Promise<(Point & { id: string })[]>,
		getEditions()
	]);

	return {
		editions,
		listItems: documents.map((document) => ({ ...document, editionsText: formatEditions(document, editions) }))
	};
};
