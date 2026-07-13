import { db } from '$lib/server/firestore';
import type { PageServerLoad } from '../../$types';

export const load: PageServerLoad = async ({ params }) => {

    const doc = await db
        .collection('testing')
        .doc('eqIpjipJWlmY1YRZQycD')
        .get();

    return doc.data();
};