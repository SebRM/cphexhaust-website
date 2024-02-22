import { env } from '$env/dynamic/public';
import { error, type NumericRange } from '@sveltejs/kit';
import type { PageLoad } from './$types';

export const load: PageLoad = async ({ fetch, params }) => {
	const pageRes = await fetch(
		env.PUBLIC_BACKEND + `/api/pages?populate=deep&filters[URL]$eq=/${params.slug}`
	);
	if (pageRes.status !== 200)
		throw error(pageRes.status as NumericRange<400, 599>, pageRes.statusText);
	const pageData = await pageRes.json();
	if (pageData.data.length == 0) throw error(404, 'Not found');
	return pageData;
};
