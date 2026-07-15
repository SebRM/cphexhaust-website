import { json, error } from '@sveltejs/kit';
import { deletePage, createPage, duplicatePage, setPageOrder, setPageData } from '$lib/server/pages';
import type { RequestHandler } from './$types';

// Handles deleting a page by its ID. Expects the page ID to be provided in the URL parameters.
export const DELETE: RequestHandler = async ({ params }) => {
	if (!params.id) {
		throw error(400, 'Missing page id');
	}

	await deletePage(params.id);

	return json({ success: true });
};

// Handles changing the order of a page. Expects a JSON body with an "order" field, which should be a number.
export const PATCH: RequestHandler = async ({ params, request }) => {
	if (!params.id) {
		throw error(400, 'Missing page id');
	}

	const { order } = await request.json();

	if (typeof order !== 'number') {
		throw error(400, 'Invalid order value');
	}

	await setPageOrder(params.id, order);

	return json({ success: true });
};

// Handles replacing page data when a page is edited. Expects a JSON body with the new page data.
export const PUT: RequestHandler = async ({ params, request }) => {
	if (!params.id) {
		throw error(400, 'Missing page id');
	}

	const pageData = await request.json();

	await setPageData(params.id, pageData);

	return json({ success: true });
};

// Handles creating a new page. Takes the ID of a page to duplicate. If 'new' is is provided as ID, an empty page is created. Returns the ID, editLink and order of the newly created page.
export const POST: RequestHandler = async ({ params }) => {
	if (params.id === 'new') {
		const newPage = await createPage();
		return json(newPage);
	} else {
		const duplicatedPage = await duplicatePage(params.id);
		return json(duplicatedPage);
	}
};
