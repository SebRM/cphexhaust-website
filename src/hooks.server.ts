import type { Handle } from '@sveltejs/kit/hooks';
import { compressResponse } from '#lib/server/compressResponse.ts';
import { validateSession } from '#lib/server/adminAuth.ts';

// This hooks runs for all requests to the server. It checks if the user is authenticated for admin routes and returns a 401 Unauthorized response if not.
// Public pages and data are compressed.
export const handle: Handle = async ({ event, resolve }) => {
	if (event.url.pathname.startsWith('/admin/api/')) {
		const session = event.cookies.get('admin_session');

		if (!session) {
			return new Response('Unauthorized', {
				status: 401
			});
		}

		const authenticated = await validateSession(session);

		// Protect all admin API routes
		if (!authenticated) {
			return new Response('Forbidden', {
				status: 403
			});
		}
	}

	const response = await resolve(event);
	const isAdmin = event.url.pathname === '/admin' || event.url.pathname.startsWith('/admin/');

	return isAdmin ? response : compressResponse(event.request, response);
};
