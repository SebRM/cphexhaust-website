import { getCourseById } from '$lib/server/courses';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params }) => {
	const course = await getCourseById(params.id);
	return { id: params.id, course };
};
