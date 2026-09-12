import { getDocumentById } from '$lib/server/orderedCollection';
import type { Point } from '$lib/types/points';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const point = (await getDocumentById('points', params.id)) as Point;
	return { id: params.id, point };
};
