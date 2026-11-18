import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { setGeneralData } from '#lib/server/general.ts';

// Handles replacing general data when it is edited. Expects a JSON body with the new general data.
export const PUT: RequestHandler = async ({ request }) => {
	const generalData = await request.json();

	await setGeneralData(generalData);

	return json({ success: true });
};
