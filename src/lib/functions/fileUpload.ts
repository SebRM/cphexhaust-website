import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';

// This should be imported to components handling file uploads.

type FileAction = () => Promise<void>;

// Registries of pending file actions. These are persistent for all imports of the module file.
// Uploads run before the document is saved, and deletions only after, so a saved document never points to a missing file.
const pendingUploads = new Set<FileAction>();
const pendingDeletions = new Set<FileAction>();

const register = (registry: Set<FileAction>, action: FileAction) => {
	registry.add(action);

	// Return function which removes the action from the registry.
	return () => {
		registry.delete(action);
	};
};

// Used by file fields to register uploads and deletions to be performed when the user saves.
export const registerUpload = (action: FileAction) => register(pendingUploads, action);
export const registerDeletion = (action: FileAction) => register(pendingDeletions, action);

// Discards all pending file actions. Used when the user leaves an edit page.
export const clearFileActions = () => {
	pendingUploads.clear();
	pendingDeletions.clear();
};

// Runs pending uploads, then the given save function, then pending deletions.
// Throws if an upload or the save fails. Failed uploads stay registered, so they are retried on the next save.
export const saveWithFileActions = async (save: () => Promise<void>) => {
	// Only handle the actions belonging to the data being saved, not those registered while saving.
	const uploads = [...pendingUploads];
	const deletions = [...pendingDeletions];

	// Wait for all uploads to settle, so none are still running if the user retries.
	const results = await Promise.allSettled(
		uploads.map(async (upload) => {
			await upload();
			pendingUploads.delete(upload);
		})
	);

	const failed = results.find((result) => result.status === 'rejected');
	if (failed) throw failed.reason;

	await save();

	// The data is saved at this point, so a failed deletion only leaves an unused file in storage.
	await Promise.all(
		deletions
			.filter((deletion) => pendingDeletions.delete(deletion))
			.map((deletion) => deletion().catch((error) => console.error('Kunne ikke slette gammel fil:', error)))
	);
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

	await assertResponseOk(response);
};

// Deletes a file from cloud storage.
export const deleteFile = async (address: string) => {
	const response = await fetch('/admin/api/files', {
		method: 'DELETE',
		body: JSON.stringify({ address })
	});

	await assertResponseOk(response);
};
