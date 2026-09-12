import { getDocuments } from '$lib/server/orderedCollection';
import type { Course } from '$lib/types/courses';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const documents = (await getDocuments('courses', ['name', 'year', 'distance', 'elevation', 'active'])) as (Course & {
		id: string;
	})[];

	return { listItems: documents };
};
