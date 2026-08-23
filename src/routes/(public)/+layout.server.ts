import type { LayoutServerLoad } from './$types';
import { getGeneralData } from '$lib/server/general';
import { getPagesMetadata } from '$lib/server/pages';

export const load: LayoutServerLoad = async () => {
	const generalData = await getGeneralData();

	const navigablePages = await getPagesMetadata(true);

	return { ...generalData, navigablePages };
};
