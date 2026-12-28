import { countEditionItems, getEditions } from '#lib/server/editions.ts';
import { getGeneralData } from '#lib/server/general.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const [{ activeEditionId, integrations }, editions, itemCounts] = await Promise.all([
		getGeneralData(),
		getEditions(),
		countEditionItems()
	]);
	return { general: { activeEditionId, integrations }, editions, itemCounts };
};
