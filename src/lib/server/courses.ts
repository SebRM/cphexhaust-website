import { db } from '$lib/server/firestore';
import type { Course } from '$lib/types/courses';

export const getCourseById = async (id: string) => {
	const course = await db.collection('courses').doc(id).get();

	return course.data() as Course;
};
