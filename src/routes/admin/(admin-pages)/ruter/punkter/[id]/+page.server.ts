import { getDocumentById } from '#lib/server/orderedCollection.ts';
import type { Point } from '#lib/types/points.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const point = (await getDocumentById('points', params.id)) as Point;
	return { id: params.id, point };
};
