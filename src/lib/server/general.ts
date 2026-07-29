import { db } from './firestore';
import type { General } from '$lib/types/general';

export const getGeneralData = async () => {
	const doc = await db.collection('general').doc('latest').get();

	return doc.data() as General;
};

export const setGeneralData = async (data: General) => {
	await db.collection('general').doc('latest').update(data);
};
