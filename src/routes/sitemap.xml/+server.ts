import { createSitemap } from '#lib/server/sitemap.ts';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async () =>
	new Response(await createSitemap(), { headers: { 'content-type': 'application/xml' } });
