import { getDocuments } from '#lib/server/orderedCollection.ts';
import type { Course } from '#lib/types/courses.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const documents = (await getDocuments('courses', ['name', 'year', 'distance', 'elevation', 'active'])) as (Course & {
		id: string;
	})[];

	return { listItems: documents };
};
