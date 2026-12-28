import { pageSizes } from '#lib/functions/layouts/pageProjection.ts';
import { getDocuments } from '#lib/server/orderedCollection.ts';
import type { Layout } from '#lib/types/layouts.js';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const documents = (await getDocuments('layouts', ['name', 'pageSize', 'scale'])) as unknown as (Pick<
		Layout,
		'name' | 'pageSize' | 'scale' | 'order'
	> & { id: string })[];

	return {
		listItems: documents.map((document) => ({
			...document,
			sizeText: pageSizes[document.pageSize].label,
			scaleText: `1:${document.scale}`
		}))
	};
};
