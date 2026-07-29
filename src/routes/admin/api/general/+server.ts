import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { setGeneralData } from '$lib/server/general';

// Handles replacing page data when a page is edited. Expects a JSON body with the new page data.
export const PUT: RequestHandler = async ({ request }) => {
	const generalData = await request.json();

	await setGeneralData(generalData);

	return json({ success: true });
};
