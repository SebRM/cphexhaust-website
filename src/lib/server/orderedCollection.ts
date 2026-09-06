import { db } from './firestore';
import { orderedCollections } from '$lib/objects/orderedCollections';

export const getDocumentById = async (collection: string, id: string) => {
	const doc = await db.collection(collection).doc(id).get();

	return doc.data();
};

export const getDocuments = async (collection: string, fields?: string[]) => {
	// Get the requested fields (or all fields if not present).
	const snapshot = fields
		? await db
				.collection(collection)
				.select(...fields, 'order')
				.orderBy('order')
				.get()
		: await db.collection(collection).orderBy('order').get();

	return snapshot.docs.map((doc) => ({
		id: doc.id,
		...(doc.data() as Record<string, any>)
	}));
};

export const deleteDocument = async (collection: string, id: string) => {
	await db.collection(collection).doc(id).delete();
};

export const createDocument = async (collection: string) => {
	const nextOrder =
		(await db.collection(collection).orderBy('order', 'desc').limit(1).get()).docs[0]?.data().order + 100 || 100;

	const emptyDocument: Record<string, any> = {
		...orderedCollections[collection]?.emptyDocument,
		order: nextOrder
	};

	const newDocumentRef = await db.collection(collection).add(emptyDocument);

	return { id: newDocumentRef.id, order: nextOrder };
};

export const duplicateDocument = async (collection: string, id: string) => {
	// Get the document to duplicate
	const documentToDuplicate = await db.collection(collection).doc(id).get();

	if (!documentToDuplicate.exists) {
		throw new Error('Document not found');
	}

	const documentData = documentToDuplicate.data();

	if (!documentData) {
		throw new Error('Document data is empty');
	}

	// Get the order of the next higher document to determine the order of the duplicated document
	const nextHigherOrder = (
		await db.collection(collection).where('order', '>', documentData.order).orderBy('order').limit(1).get()
	).docs[0]?.data().order;

	// Let the order of the new document be the average of the order of the document to duplicate and the next higher document,
	// or 100 more than the order of the document to duplicate if there is no next higher document.
	const nextOrder = nextHigherOrder ? (documentData.order + nextHigherOrder) / 2 : documentData.order + 100;

	const newDocumentRef = await db.collection(collection).add({
		...documentData,
		order: nextOrder
	});

	return { id: newDocumentRef.id, order: nextOrder };
};

export const setDocumentOrder = async (collection: string, id: string, order: number) => {
	await db.collection(collection).doc(id).update({ order });
};

export const setDocumentData = async (collection: string, id: string, documentData: Partial<any>) => {
	await db.collection(collection).doc(id).update(documentData);
};
