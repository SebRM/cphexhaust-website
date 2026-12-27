import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';

export const getOrderedDocuments = async <T>(
	collection: string,
	fields?: string[],
	ids?: string[],
	orderByIds: boolean = false
) => {
	const params = new URLSearchParams();

	if (fields) {
		for (const field of fields) {
			params.append('fields', field);
		}
	}

	if (ids) {
		for (const id of ids) {
			params.append('ids', id);
		}
	}

	if (orderByIds) {
		params.append('orderByIds', 'true');
	}

	const response = await fetch(`/api/${collection}?${params}`);
	await assertResponseOk(response);
	const { data } = await response.json();

	return data as T[];
};
