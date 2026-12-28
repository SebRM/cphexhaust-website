import { FieldValue } from 'firebase-admin/firestore';
import type { Edition } from '#lib/types/editions.js';
import { isInEdition } from '#lib/functions/editions.ts';
import { orderedCollections } from '#lib/objects/orderedCollections.ts';
import { db } from './firestore';
import { getGeneralData } from './general';
import { getDocuments } from './orderedCollection';

const ITEM_COLLECTIONS = ['courses', 'maps', 'points'] as const;
type ItemCollection = (typeof ITEM_COLLECTIONS)[number];

/** All editions, newest first. */
export const getEditions = async () => (await getDocuments('editions')) as unknown as (Edition & { id: string })[];

const getItems = async (collection: ItemCollection) =>
	(await getDocuments(collection, ['editionIds'])) as { id: string; editionIds?: string[] }[];

/** The number of routes, maps and points that belong to each edition. */
export const countEditionItems = async () => {
	const items = await Promise.all(ITEM_COLLECTIONS.map(getItems));
	const counts: Record<string, Record<ItemCollection, number>> = {};
	ITEM_COLLECTIONS.forEach((collection, i) => {
		for (const { editionIds = [] } of items[i]) {
			for (const id of new Set(editionIds)) {
				counts[id] ??= { courses: 0, maps: 0, points: 0 };
				counts[id][collection]++;
			}
		}
	});
	return counts;
};

/** Creates an edition and places it first. It can take over the area, maps, points and optionally the routes of another
 * edition. Everything is written at once, so an edition is never half created. */
export const createEdition = async (name: string, copyFrom?: string, withCourses = false) => {
	const editions = await getEditions();
	const source = copyFrom ? editions.find(({ id }) => id === copyFrom) : undefined;
	if (copyFrom && !source) throw new Error('Udgaven, der skal kopieres fra, findes ikke længere.');

	const batch = db.batch();
	const edition = db.collection('editions').doc();
	batch.set(edition, {
		...orderedCollections.editions.emptyDocument,
		name,
		...(source?.bounds && { bounds: source.bounds }),
		order: editions.length ? editions[0].order! - 100 : 100
	});

	if (source) {
		for (const collection of ITEM_COLLECTIONS) {
			if (collection === 'courses' && !withCourses) continue;
			for (const item of await getItems(collection)) {
				if (!isInEdition(item, source.id)) continue;
				batch.update(db.collection(collection).doc(item.id), { editionIds: FieldValue.arrayUnion(edition.id) });
			}
		}
	}

	await batch.commit();
	return { id: edition.id };
};

/** Deletes an edition. Its routes, maps and points are kept, but no longer belong to it. */
export const deleteEdition = async (id: string) => {
	const { activeEditionId } = await getGeneralData();
	if (id === activeEditionId) throw new Error('Den aktive udgave kan ikke slettes. Vælg en anden aktiv udgave først.');

	const batch = db.batch();
	for (const collection of ITEM_COLLECTIONS) {
		for (const item of await getItems(collection)) {
			if (!isInEdition(item, id)) continue;
			batch.update(db.collection(collection).doc(item.id), { editionIds: FieldValue.arrayRemove(id) });
		}
	}
	batch.delete(db.collection('editions').doc(id));
	await batch.commit();
};
