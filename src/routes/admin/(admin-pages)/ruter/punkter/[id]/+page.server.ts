import { getEditions } from '#lib/server/editions.ts';
import { getDocumentById } from '#lib/server/orderedCollection.ts';
import type { Point } from '#lib/types/points.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const [point, editions] = await Promise.all([
		getDocumentById('points', params.id) as Promise<unknown> as Promise<Point>,
		getEditions()
	]);
	return { id: params.id, point, editions };
};
