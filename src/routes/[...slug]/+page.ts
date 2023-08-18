import { error } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const pageRes = await fetch(
		`http://localhost:1337/api/pages?populate=deep&filters[URL]$eq=/${params.slug}`
	);
	if (pageRes.status !== 200) throw error(pageRes.status, pageRes.statusText);
	const pageData = await pageRes.json();
	if (pageData.data.length == 0) throw error(404, 'Not found');
	return pageData;
};
