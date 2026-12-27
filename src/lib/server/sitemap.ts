import { getPageUrl } from '#lib/functions/getPageUrl.ts';
import { getPagesMetadata } from './pages';

const escapeXml = (text: string) => text.replaceAll('&', '&amp;').replaceAll("'", '&apos;');

/** Lists the pages in the navigation for search engines. Other pages are left out, as they can be drafts or outdated. */
export const createSitemap = async () => {
	const pages = await getPagesMetadata(true);
	const urls = pages.map(({ slug }) => `\t<url><loc>${escapeXml(getPageUrl(slug))}</loc></url>`);

	return [
		'<?xml version="1.0" encoding="UTF-8"?>',
		'<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
		...urls,
		'</urlset>',
		''
	].join('\n');
};
