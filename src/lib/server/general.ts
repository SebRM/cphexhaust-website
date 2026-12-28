import { db } from './firestore';
import type { General } from '#lib/types/general.js';
import type { Edition } from '#lib/types/editions.js';
import { getDocumentById } from './orderedCollection';

export const getGeneralData = async () => {
	const doc = await db.collection('general').doc('latest').get();

	return doc.data() as General;
};

/** The general data for visitors, with the date and event ID of the active edition. */
export const getPublicGeneralData = async () => {
	const general = await getGeneralData();
	const edition = general.activeEditionId
		? ((await getDocumentById('editions', general.activeEditionId)) as Edition | undefined)
		: undefined;

	// The race data was stored in the general data before editions existed.
	const { date = '', startTime = '', sportstiming = '' } = edition ?? { ...general, ...general.integrations };

	return { ...general, date, startTime, integrations: { ...general.integrations, sportstiming } };
};

/** Fields that are missing from the data are kept, so each tab in the admin panel only saves its own. */
export const setGeneralData = async (data: Partial<General>) => {
	await db.collection('general').doc('latest').update(data);
};
