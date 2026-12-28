import { json } from '@sveltejs/kit';
import { createEdition } from '#lib/server/editions.ts';
import type { RequestHandler } from './$types';

// Creates an edition, optionally with the area, maps, points and routes of another one. Returns the id of the new one.
export const POST: RequestHandler = async ({ request }) => {
	const { name, copyFrom, withCourses } = await request.json();

	if (typeof name !== 'string' || !name.trim()) {
		return json({ error: 'Udgaven skal have et navn.' }, { status: 400 });
	}

	try {
		return json(await createEdition(name.trim(), copyFrom, withCourses === true));
	} catch (error) {
		console.error('Could not create the edition:', error);
		return json({ error: error instanceof Error ? error.message : undefined }, { status: 500 });
	}
};
