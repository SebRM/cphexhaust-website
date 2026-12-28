import type { Actions, PageServerLoad } from './$types';

import { dev } from '$app/env';
import { ADMIN_PASSWORD_HASH } from '$app/env/private';
import bcrypt from 'bcrypt';
import { fail, redirect } from '@sveltejs/kit';
import { createSession, validateSession } from '#lib/server/adminAuth.ts';
import { clearLoginAttempts, getClientId, registerLoginAttempt } from '#lib/server/loginAttempts.ts';

// Automatically redirects to admin panel if user is logged on (cookie exists).
export const load: PageServerLoad = async ({ cookies }) => {
	const session = cookies.get('admin_session');

	if (session && (await validateSession(session))) {
		throw redirect(303, 'admin/sider');
	}
};

// Handles logging on to the admin panel.
export const actions = {
	default: async ({ request, cookies, getClientAddress }) => {
		// Gets password from the form
		const password = (await request.formData()).get('password');

		// Return with failure if password cannot be passed
		if (typeof password !== 'string') {
			return fail(400, { error: 'Ugyldig adgangskode: Prøv igen.' });
		}

		const clientId = getClientId(request, getClientAddress);
		if (!(await registerLoginAttempt(clientId))) {
			return fail(429, { error: 'For mange forsøg. Vent 15 minutter, og prøv igen.' });
		}

		const valid = await bcrypt.compare(password, ADMIN_PASSWORD_HASH);

		if (!valid) {
			return fail(401, { error: 'Forkert adgangskode. Prøv igen.' });
		}

		await clearLoginAttempts(clientId);

		// Create Session in database and get uuid to validate later.
		const sessionUUID = await createSession(request.headers.get('user-agent'), getClientAddress());

		// Sets the session cookie.
		cookies.set('admin_session', sessionUUID, {
			path: '/',
			httpOnly: true,
			// Browsers reject secure cookies over http, which is how phones on the same network reach the dev server.
			secure: !dev,
			sameSite: 'strict'
		});

		// If login is succesful, then redirect to admin panel.
		throw redirect(303, 'admin/generelt');
	}
} satisfies Actions;
