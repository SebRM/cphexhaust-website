import { getDocuments } from '$lib/server/orderedCollection';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const documents = await getDocuments('courses', ['name', 'year', 'distance', 'elevation', 'active']);

	return { listItems: documents };
};
