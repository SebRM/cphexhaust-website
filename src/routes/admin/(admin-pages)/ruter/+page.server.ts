import { formatEditions } from '#lib/functions/editions.ts';
import { getEditions } from '#lib/server/editions.ts';
import { getDocuments } from '#lib/server/orderedCollection.ts';
import type { Course } from '#lib/types/courses.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [documents, editions] = await Promise.all([
		getDocuments('courses', ['name', 'editionIds', 'distance', 'elevation']) as Promise<unknown> as Promise<
			(Course & { id: string })[]
		>,
		getEditions()
	]);

	return {
		editions,
		listItems: documents.map((document) => ({ ...document, editionsText: formatEditions(document, editions) }))
	};
};
