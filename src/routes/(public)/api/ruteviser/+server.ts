import { json } from '@sveltejs/kit';
import { getRuteviserData } from '#lib/server/ruteviser.ts';
import type { RequestHandler } from './$types';

// The routes, maps and points of one edition. Takes the ids of the editions that can be shown and the requested one.
export const GET: RequestHandler = async ({ url }) =>
	json(await getRuteviserData(url.searchParams.getAll('show'), url.searchParams.get('edition')));
