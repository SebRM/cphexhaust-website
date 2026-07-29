import { getGeneralData } from '$lib/server/general';
import type { PageServerLoad } from '../../$types';

export const load: PageServerLoad = async ({ params }) => {
	return await getGeneralData();
};
