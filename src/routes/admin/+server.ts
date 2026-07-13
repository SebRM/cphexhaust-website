import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

// Handles logout request by deleting session cookie and throwing redirect.
export const POST: RequestHandler = async ({ cookies }) => {
    cookies.delete('admin_session', {
        path: '/'
    });

    throw redirect(303, '/admin/login');
}