import { db } from './firestore';
import { deleteFiles, duplicateFiles } from './documentFiles';
import { orderedCollections } from '#lib/objects/orderedCollections.ts';
import { FieldPath } from 'firebase-admin/firestore';

export const isOrderedCollection = (collection: string) => {
	return Object.keys(orderedCollections).includes(collection);
};

export const getDocumentById = async (collection: string, id: string) => {
	if (!isOrderedCollection(collection)) throw `Collection ${collection} is not an ordered collection`;
	const doc = await db.collection(collection).doc(id).get();

	return doc.data();
};

/** Get the requested fields (or all fields if not present) of the documents with provided ids (or all if ids is not present).
 *
 * ids must contain no more than 30 ids due to limitations in Firestore.
 */
export const getDocuments = async (
	collection: string,
	fields?: string[],
	ids?: string[],
	orderByIds: boolean = false
) => {
	if (!isOrderedCollection(collection)) {
		throw `Collection ${collection} is not an ordered collection`;
	}

	const hasFields = fields && fields.length !== 0;
	const hasIds = ids && ids.length !== 0;
	const col = db.collection(collection);
	const selection = hasFields ? col.select(...fields, 'order') : col;
	const orderedSelection = !orderByIds ? selection.orderBy('order') : selection;
	const limitedSelection = hasIds ? orderedSelection.where(FieldPath.documentId(), 'in', ids) : orderedSelection;
	const snapshot = await limitedSelection.get();

	const documents = snapshot.docs.map((doc) => ({
		...(doc.data() as Record<string, unknown>),
		id: doc.id
	}));

	if (orderByIds && ids) {
		const idOrder = new Map(ids.map((id, index) => [id, index]));
		documents.sort((a, b) => idOrder.get(a.id)! - idOrder.get(b.id)!);
	}

	return documents;
};

/** Deletes a document and its files in storage. */
export const deleteDocument = async (collection: string, id: string) => {
	if (!isOrderedCollection(collection)) throw `Collection ${collection} is not an ordered collection`;
	const documentData = await getDocumentById(collection, id);
	await db.collection(collection).doc(id).delete();

	// The document is deleted at this point, so a failure here only leaves unused files in storage.
	try {
		await deleteFiles(documentData);
	} catch (error) {
		console.error(`Could not delete the files of ${collection}/${id}:`, error);
	}
};

export const createDocument = async (collection: string) => {
	if (!isOrderedCollection(collection)) throw `Collection ${collection} is not an ordered collection`;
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
	if (!isOrderedCollection(collection)) throw `Collection ${collection} is not an ordered collection`;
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

	// Give the new document its own copies of all files, so replacing a file in one document doesn't affect the other.
	const deleteCopies = await duplicateFiles(documentData);

	try {
		const newDocumentRef = await db.collection(collection).add({
			...documentData,
			order: nextOrder
		});

		return { id: newDocumentRef.id, order: nextOrder };
	} catch (error) {
		await deleteCopies();
		throw error;
	}
};

export const setDocumentOrder = async (collection: string, id: string, order: number) => {
	if (!isOrderedCollection(collection)) throw `Collection ${collection} is not an ordered collection`;
	await db.collection(collection).doc(id).update({ order });
};

export const setDocumentData = async (collection: string, id: string, documentData: Partial<any>) => {
	if (!isOrderedCollection(collection)) throw `Collection ${collection} is not an ordered collection`;
	await db.collection(collection).doc(id).update(documentData);
};
