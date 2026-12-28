import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';
import { createFileAddress } from '#lib/functions/createFileAddress.ts';
import { splitFilename } from '#lib/functions/filenames.ts';
import { findFiles } from '#lib/functions/findFiles.ts';
import { MAX_FILE_SIZE } from '#lib/functions/validateFile.ts';
import type { FileMetadata } from '#lib/types/fileMetadata.js';

// Files chosen by the user, which are uploaded to the given addresses on the next save.
// Shared by all file fields, as the module is only loaded once.
const pendingUploads = new Map<string, File>();

// Browsers often don't know the types of these files, but the course calculation depends on them.
const courseFileTypes: Record<string, string> = {
	'.gpx': 'application/gpx+xml',
	'.kml': 'application/vnd.google-earth.kml+xml'
};

// Registers a file to be uploaded when the user saves. Returns the metadata to store in the data being edited.
// If the metadata is no longer in the data at that point, the file is not uploaded.
export const queueUpload = (file: File, path: string): FileMetadata => {
	const type = courseFileTypes[splitFilename(file.name).extension.toLowerCase()] ?? file.type;
	const address = createFileAddress(path, file.name);

	pendingUploads.set(address, new File([file], file.name, { type }));

	return { filename: file.name, address, type, size: file.size };
};

// Whether the file at the given address has been chosen by the user, but not uploaded yet.
export const isUploadPending = (address: string) => pendingUploads.has(address);

// Returns a file that has been chosen by the user, but not uploaded yet.
export const getPendingUpload = (address: string) => pendingUploads.get(address);

// Discards all pending uploads. Used when the user leaves an edit page.
export const clearPendingUploads = () => pendingUploads.clear();

// Returns a function which saves data together with its files. It uploads new files, then runs the given save function,
// then deletes files that are no longer used anywhere in the data, so saved data never points to a missing file.
//
// It throws if an upload or the save fails. Nothing is deleted then, and failed uploads are retried on the next save.
// The data must be everything that is saved, or files still in use could be deleted.
export const createFileSaver = (initialData: unknown) => {
	const getAddresses = (data: unknown) => new Set(findFiles(data).map(({ address }) => address));

	// Addresses which can exist in storage and belong to the data being edited.
	const knownAddresses = getAddresses(initialData);

	return async (data: unknown, save: () => Promise<void>) => {
		const usedAddresses = getAddresses(data);

		// Forget files that were replaced or removed again before saving.
		for (const address of pendingUploads.keys()) {
			if (!usedAddresses.has(address)) pendingUploads.delete(address);
		}

		const unusedAddresses = [...knownAddresses].filter((address) => !usedAddresses.has(address));

		// Added before saving, since the files can be uploaded even if the save fails.
		usedAddresses.forEach((address) => knownAddresses.add(address));

		// Wait for all uploads to settle, so none are still running if the user retries.
		const results = await Promise.allSettled(
			[...pendingUploads].map(async ([address, file]) => {
				await uploadFile(address, file);
				pendingUploads.delete(address);
			})
		);

		const failed = results.find((result) => result.status === 'rejected');
		if (failed) throw failed.reason;

		await save();

		// The data is saved at this point, so a failed deletion only leaves an unused file in storage.
		await Promise.all(
			unusedAddresses.map((address) => {
				knownAddresses.delete(address);
				return deleteFile(address).catch((error) => console.error('Kunne ikke slette ubrugt fil:', error));
			})
		);
	};
};

// Uploads a file to cloud storage.
export const uploadFile = async (address: string, file: File) => {
	if (file.size > MAX_FILE_SIZE) return uploadLargeFile(address, file);

	const formData = new FormData();
	formData.append('file', file);
	formData.append('address', address);

	const response = await fetch('/admin/api/files', {
		method: 'POST',
		body: formData
	});

	await assertResponseOk(response);
};

// Uploads a file directly to cloud storage, since our own server only accepts files up to a certain size.
const uploadLargeFile = async (address: string, file: File) => {
	const response = await fetch('/admin/api/files/upload-session', {
		method: 'POST',
		body: JSON.stringify({ address, type: file.type })
	});
	await assertResponseOk(response);

	const { url } = await response.json();
	const upload = await fetch(url, { method: 'PUT', body: file });
	if (!upload.ok) throw new Error(`${file.name} kunne ikke uploades (fejlkode ${upload.status}).`);
};

// Deletes a file from cloud storage.
export const deleteFile = async (address: string) => {
	const response = await fetch('/admin/api/files', {
		method: 'DELETE',
		body: JSON.stringify({ address })
	});

	await assertResponseOk(response);
};
