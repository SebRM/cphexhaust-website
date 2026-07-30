const getNestedProperties = (keys: string[], object: any) => {
	const key = keys[0];

	if (keys.length === 1) {
		return object[key];
	} else {
		keys.splice(0, 1); // Removes first item
		return getNestedProperties(keys, object[key]);
	}
};
