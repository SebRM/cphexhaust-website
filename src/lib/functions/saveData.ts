// Imported by components that need to fetch api routes for saving data to the database.

// Function to fetch a given resource (api route) with given data.
export const saveData = async (resource: string | URL, data: any) => {
	// Fetch the given resource with the given data. Display an error on failure.
	try {
		await fetch(resource, {
			method: 'PUT',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify(data)
		});
	} catch (error) {
		alert(`Der opstod en fejl under gemning af dataene. \n ${error}`);
		return;
	}
};
