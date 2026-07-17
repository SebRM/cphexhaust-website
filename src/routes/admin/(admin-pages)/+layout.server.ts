import { redirect } from '@sveltejs/kit';
import type { LayoutServerLoad } from './$types';
import { validateSession } from '$lib/server/admin_auth';

export const load: LayoutServerLoad = async ({ cookies }) => {
	const session = cookies.get('admin_session');

	if (!session || !(await validateSession(session))) {
		throw redirect(303, '/admin/generelt');
	}
};
