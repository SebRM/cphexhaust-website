// This should be imported to components handling file uploads.

// Create a registry of file actions to be performed. This is persistant for all imports of the module file.
const fileActions = new Set<() => Promise<void>>();

// Defines a function which takes an action (uploader or deleter function) as input and adds it to the set of actions.
// Used by file fields to register fetch promises when a file upload is pending.
export const registerFileAction = (func: () => Promise<void>) => {
	// Adds supplied uploader function to set of uploaders
	fileActions.add(func);

	// Return function which deletes the uploader from the set of uploaders.
	return () => fileActions.delete(func);
};

// Runs all uploader functions in the uploaders registry.
// Used on admin pages where file fields are present. Typically runs when the user hits saves before updating database.
export const commitFileActions = async () => {
	// Get an array of promises by running each uploader function (running async function without await returns the Promise)
	const promises = [...fileActions].map((uploader) => uploader());

	// Clear the set of files to upload
	fileActions.clear();

	// Return single promise of all uploaders using Promise.all().
	return Promise.all(promises);
};

// Uploads a file to cloud storage.
export const uploadFile = async (address: string, file: File) => {
	const formData = new FormData();
	formData.append('file', file);
	formData.append('address', address);

	const response = await fetch('/admin/api/files', {
		method: 'POST',
		body: formData
	});

	if (!response.ok) {
		const errorData = await response.json();
		throw new Error(errorData.error || 'Unknown error occurred during file upload.');
	}

	return;
};

// Deletes a file from cloud storage.
export const deleteFile = async (address: string) => {
	const response = await fetch('/admin/api/files', {
		method: 'DELETE',
		body: JSON.stringify({ address })
	});

	if (!response.ok) {
		const errorData = await response.json();
		throw new Error(errorData.error || 'Unknown error occurred during file deletion.');
	}

	return;
};
