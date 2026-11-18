import type { LayoutServerLoad } from './$types';
import { getGeneralData } from '#lib/server/general.ts';
import { getPagesMetadata } from '#lib/server/pages.ts';

export const load: LayoutServerLoad = async () => {
	const generalData = await getGeneralData();

	const navigablePages = await getPagesMetadata(true);

	return { ...generalData, navigablePages };
};
