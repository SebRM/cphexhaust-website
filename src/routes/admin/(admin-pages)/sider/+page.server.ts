import { getPagesMetadata } from '$lib/server/pages';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const pagesMetadata = await getPagesMetadata();

	const pages = pagesMetadata.map((pageMetadata) => ({
		displayFields: [pageMetadata.title, pageMetadata.slug, pageMetadata.nav],
		id: pageMetadata.id,
		editLink: 'sider/' + pageMetadata.id,
		order: pageMetadata.order
	}));

	return { listItems: pages };
};
