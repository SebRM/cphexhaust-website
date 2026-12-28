import { json } from '@sveltejs/kit';
import { deleteEdition } from '#lib/server/editions.ts';
import { setDocumentData, setDocumentOrder } from '#lib/server/orderedCollection.ts';
import type { RequestHandler } from './$types';

// Used instead of the general endpoint for ordered collections, which must not create, duplicate or delete editions.

export const PUT: RequestHandler = async ({ params, request }) => {
	await setDocumentData('editions', params.id, await request.json());
	return json({ success: true });
};

export const PATCH: RequestHandler = async ({ params, request }) => {
	const { order } = await request.json();
	if (typeof order !== 'number') return json({ error: 'Invalid order value' }, { status: 400 });

	await setDocumentOrder('editions', params.id, order);
	return json({ success: true });
};

export const DELETE: RequestHandler = async ({ params }) => {
	try {
		await deleteEdition(params.id);
		return json({ success: true });
	} catch (error) {
		console.error('Could not delete the edition:', error);
		return json({ error: error instanceof Error ? error.message : undefined }, { status: 500 });
	}
};
