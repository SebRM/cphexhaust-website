import { json, error } from '@sveltejs/kit';
import { setCourseData } from '$lib/server/courses';
import type { RequestHandler } from './$types';

// Handles replacing course data when a course is edited. Expects a JSON body with the new course data.
export const PUT: RequestHandler = async ({ params, request }) => {
	if (!params.id) {
		throw error(400, 'Missing page id');
	}

	const courseData = await request.json();

	await setCourseData(params.id, courseData);

	return json({ success: true });
};
