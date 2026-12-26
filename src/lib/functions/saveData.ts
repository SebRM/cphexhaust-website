import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';

// Imported by components that need to fetch api routes for saving data to the database.

// Function to fetch a given resource (api route) with given data. Throws an error if the data was not saved.
export const saveData = async (resource: string | URL, data: any) => {
	const response = await fetch(resource, {
		method: 'PUT',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify(data)
	});

	await assertResponseOk(response);
};
