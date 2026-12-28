import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { deleteSession } from '#lib/server/adminAuth.ts';

// Handles logout request by deleting session cookie and throwing redirect.
export const POST: RequestHandler = async ({ cookies }) => {
	const session = cookies.get('admin_session');

	if (session) await deleteSession(session);

	cookies.delete('admin_session', {
		path: '/'
	});

	throw redirect(303, '/admin');
};
