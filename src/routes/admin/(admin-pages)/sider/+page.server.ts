import { getPagesMetadata } from '#lib/server/pages.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const pagesMetadata = await getPagesMetadata();

	return { listItems: pagesMetadata };
};
