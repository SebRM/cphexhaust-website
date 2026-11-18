import { json, error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import {
	createDocument,
	deleteDocument,
	duplicateDocument,
	setDocumentData,
	setDocumentOrder
} from '#lib/server/orderedCollection.ts';

// Handles deleting a document by its ID. Expects the collection and document ID to be provided in the URL parameters.
export const DELETE: RequestHandler = async ({ params }) => {
	if (!params.id) {
		throw error(400, 'Missing page id');
	}

	await deleteDocument(params.collection, params.id);

	return json({ success: true });
};

// Handles changing the order of a document. Expects a JSON body with an "order" field, which should be a number.
export const PATCH: RequestHandler = async ({ params, request }) => {
	if (!params.id) {
		throw error(400, 'Missing page id');
	}

	const { order } = await request.json();

	if (typeof order !== 'number') {
		throw error(400, 'Invalid order value');
	}

	await setDocumentOrder(params.collection, params.id, order);

	return json({ success: true });
};

// Handles replacing document data when a document is edited. Expects a JSON body with the new document data.
export const PUT: RequestHandler = async ({ params, request }) => {
	if (!params.id) {
		throw error(400, 'Missing page id');
	}

	const documentData = await request.json();

	await setDocumentData(params.collection, params.id, documentData);

	return json({ success: true });
};

// Handles creating a new document. Takes the collection and ID of a document to duplicate.
// If 'new' is  provided as ID, an empty document is created. Returns the ID and order of the newly created page.
export const POST: RequestHandler = async ({ params }) => {
	if (params.id === 'new') {
		const newDocument = await createDocument(params.collection);
		return json(newDocument);
	} else {
		const duplicatedDocument = await duplicateDocument(params.collection, params.id);
		return json(duplicatedDocument);
	}
};
