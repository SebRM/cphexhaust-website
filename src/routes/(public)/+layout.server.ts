import type { LayoutServerLoad } from './$types';
import { getPublicGeneralData } from '#lib/server/general.ts';
import { getPagesMetadata } from '#lib/server/pages.ts';

export const load: LayoutServerLoad = async () => {
	const [generalData, navigablePages] = await Promise.all([getPublicGeneralData(), getPagesMetadata(true)]);

	return { ...generalData, navigablePages };
};
