import type { Handle } from '@sveltejs/kit/hooks';
import { SITE_URL } from '#lib/functions/getPageUrl.ts';
import { compressResponse } from '#lib/server/compressResponse.ts';
import { validateSession } from '#lib/server/adminAuth.ts';

// This hook runs for all requests to the server. It only lets authenticated users use the admin panel and its API.
// Public pages and data are compressed, and www is redirected to the main address.
export const handle: Handle = async ({ event, resolve }) => {
	if (event.url.hostname === `www.${new URL(SITE_URL).hostname}`) {
		// 308 is a permanent redirect, so search engines move everything to the main address.
		return new Response(null, {
			status: 308,
			headers: { location: SITE_URL + event.url.pathname + event.url.search }
		});
	}

	// The route is what SvelteKit is about to run. The address must not be used to decide this, since it can be written
	// in several ways: /%61dmin/api is also /admin/api. The route is null if the address doesn't exist.
	const route = event.route.id ?? '';

	// Everything below /admin needs a login. Only /admin itself doesn't, which is the login page.
	if (route.startsWith('/admin/')) {
		const session = event.cookies.get('admin_session');
		const authenticated = Boolean(session) && (await validateSession(session!));

		if (!authenticated && route.startsWith('/admin/api/')) {
			return session ? new Response('Forbidden', { status: 403 }) : new Response('Unauthorized', { status: 401 });
		}

		// The layout of the admin pages checks this too, but the data of a page can be requested without its layout.
		if (!authenticated) return new Response(null, { status: 303, headers: { location: '/admin' } });
	}

	const response = await resolve(event);
	const isAdmin = route === '/admin' || route.startsWith('/admin/');

	return isAdmin ? response : compressResponse(event.request, response);
};
