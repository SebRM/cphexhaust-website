import { getDocuments, isOrderedCollection } from '#lib/server/orderedCollection.ts';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ params, url }) => {
	const collection = params.collection;
	if (!isOrderedCollection(collection)) {
		throw error(404, 'Unknown ordered collection');
	}

	// It is possible to add a privateFields to the objects
	// in orderedCollections and refuse to return them here.

	const fields = url.searchParams.getAll('fields');
	const ids = url.searchParams.getAll('ids');

	const orderByIds = url.searchParams?.get('orderByIds') === 'true';

	const documents = await getDocuments(collection, fields, ids, orderByIds);

	return json({
		success: true,
		data: documents
	});
};
