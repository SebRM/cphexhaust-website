import type { Actions, PageServerLoad } from './$types';

import { env } from '$env/dynamic/private'
import bcrypt from 'bcrypt'
import crypto from 'crypto';
import { fail, redirect } from '@sveltejs/kit';

// Automatically redirects to admin panel if user is logged on (cookie exists).
export const load: PageServerLoad = ({ cookies }) => {
    const session = cookies.get('admin_session');

    if (session === 'todo') {
        throw redirect(303, 'admin/generelt')
    }
};

// Handles logging on to the admin panel.
export const actions = {
    default: async ({ request, cookies }) => {

        console.log({ 'admin cookies 1': cookies.getAll() })

        // Gets password from the form
        const password = (await request.formData()).get('password')

        // Return with failure if password cannot be passed
        if (typeof password !== 'string') {
            return fail(400, { error: 'Ugyldig adgangskode: Prøv igen.' })
        }

        const valid = await bcrypt.compare(password, env.ADMIN_PASSWORD_HASH)

        if (!valid) {
            return fail(401, { error: 'Forkert adgangskode. Prøv igen.' })
        }

        // Sets the session cookie.
        cookies.set('admin_session', 'todo', {
            path: '/',
            httpOnly: true,
            secure: true,
            sameSite: 'strict'
        });

        // If login is succesful, then redirect to admin panel. 
        throw redirect(303, 'admin/generelt')
    }
} satisfies Actions;