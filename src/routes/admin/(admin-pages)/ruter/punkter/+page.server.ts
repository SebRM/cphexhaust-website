import { getDocuments } from '$lib/server/orderedCollection';
import type { PageServerLoad } from './$types';
import type { Point } from '$lib/types/points';

export const load: PageServerLoad = async () => {
	const documents = (await getDocuments('points')) as (Point & { id: string })[];

	return { listItems: documents };
};
