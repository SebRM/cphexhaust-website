import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';

export const getOrderedDocuments = async <T>(collection: string, fields?: string[]) => {
	const params = new URLSearchParams();

	if (fields) {
		for (const field of fields) {
			params.append('fields', field);
		}
	}

	const response = await fetch(`/api/${collection}?${params}`);
	await assertResponseOk(response);
	const { data } = await response.json();

	return data as T[];
};
