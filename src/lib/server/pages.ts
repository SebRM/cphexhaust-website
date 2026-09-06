import { db } from './firestore';
import type { Page, PageMetadata } from '$lib/types/pages';

export const getPagesMetadata = async (navigableOnly: boolean = false) => {
	const snapshot = navigableOnly
		? await db
				.collection('pages')
				.where('nav', '==', true) // If navigableOnly is true, only fetch pages where nav is true (to be used in header)
				.select('title', 'slug', 'nav', 'order')
				.orderBy('order')
				.get()
		: await db.collection('pages').select('title', 'slug', 'nav', 'order').orderBy('order').get();

	return snapshot.docs.map((doc) => ({
		id: doc.id,
		...(doc.data() as PageMetadata)
	}));
};

export const getPageBySlug = async (slug: string) => {
	const snapshot = await db.collection('pages').where('slug', '==', slug).limit(1).get();

	return snapshot.docs[0].data() as Page;
};
