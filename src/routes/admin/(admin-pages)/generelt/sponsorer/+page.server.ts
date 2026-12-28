import { getGeneralData } from '#lib/server/general.ts';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async () => {
	const { sponsors } = await getGeneralData();
	return { sponsors };
};
