import { getEditions } from '#lib/server/editions.ts';
import { getDocumentById } from '#lib/server/orderedCollection.ts';
import type { Course } from '#lib/types/courses.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const [course, editions] = await Promise.all([
		getDocumentById('courses', params.id) as Promise<unknown> as Promise<Course>,
		getEditions()
	]);
	return { id: params.id, course, editions };
};
