// The official address of the website. The website can also be reached at its Cloud Run address (run.app),
// so this is used to tell search engines and social media which address to show.
export const SITE_URL = 'https://cphexhausttrail.dk';

/** Returns the full official address of a page from its slug, e.g. '/info'. */
export const getPageUrl = (slug: string) => SITE_URL + encodeURI(slug);
