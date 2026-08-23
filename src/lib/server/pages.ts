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

export const getPageById = async (id: string) => {
	const doc = await db.collection('pages').doc(id).get();

	return doc.data() as Page;
};

export const getPageBySlug = async (slug: string) => {
	const snapshot = await db.collection('pages').where('slug', '==', slug).limit(1).get();

	return snapshot.docs[0].data() as Page;
};

export const deletePage = async (id: string) => {
	await db.collection('pages').doc(id).delete();
};

export const createPage = async () => {
	const nextOrder =
		(await db.collection('pages').orderBy('order', 'desc').limit(1).get()).docs[0]?.data().order + 100 || 100;

	const newPageRef = await db.collection('pages').add({
		title: '',
		slug: '',
		order: nextOrder,
		nav: false,
		content: []
	});

	return { id: newPageRef.id, editLink: 'sider/' + newPageRef.id, order: nextOrder };
};

export const duplicatePage = async (id: string) => {
	// Get the page to duplicate
	const pageToDuplicate = await db.collection('pages').doc(id).get();

	if (!pageToDuplicate.exists) {
		throw new Error('Page not found');
	}

	const pageData = pageToDuplicate.data();

	if (!pageData) {
		throw new Error('Page data is empty');
	}

	// Get the order of the next higher page to determine the order of the duplicated page
	const nextHigherOrder = (
		await db.collection('pages').where('order', '>', pageData.order).orderBy('order').limit(1).get()
	).docs[0]?.data().order;

	// Let the order of the new page be the average of the order of the page to duplicate and the next higher page,
	// or 50 more than the order of the page to duplicate if there is no next higher page.
	const nextOrder = nextHigherOrder ? (pageData.order + nextHigherOrder) / 2 : pageData.order + 50;

	const newPageRef = await db.collection('pages').add({
		...pageData,
		order: nextOrder
	});

	return { id: newPageRef.id, editLink: 'sider/' + newPageRef.id, order: nextOrder };
};

export const setPageOrder = async (id: string, order: number) => {
	await db.collection('pages').doc(id).update({ order });
};

export const setPageData = async (id: string, pageData: Partial<Page>) => {
	await db.collection('pages').doc(id).update(pageData);
};
