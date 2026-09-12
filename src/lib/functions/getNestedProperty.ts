export type DisplayValue = string | number | boolean | undefined;

export const getNestedProperty = (path: string, object: object): DisplayValue => {
	const value = path.split('.').reduce<unknown>((current, key) => {
		if (current === null || current === undefined) return undefined;

		return (current as Record<string, unknown>)[key];
	}, object);

	if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' || value === undefined) {
		return value;
	}

	return undefined;
};
