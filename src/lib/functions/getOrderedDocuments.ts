export const getOrderedDocuments = async <T>(collection: string, fields?: string[], ids?: string[]) => {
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

	const response = await fetch(`/api/${collection}?${params}`);
	const { data } = await response.json();

	return data as T[];
};
