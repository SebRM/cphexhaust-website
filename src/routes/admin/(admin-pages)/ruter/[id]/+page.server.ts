import { getDocumentById } from '#lib/server/orderedCollection.ts';
import type { Course } from '#lib/types/courses.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const course = (await getDocumentById('courses', params.id)) as Course;
	return { id: params.id, course };
};
