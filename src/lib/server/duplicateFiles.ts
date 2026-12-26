import { bucket } from './storage';
import { createFileAddress } from '#lib/functions/createFileAddress.ts';
import type { FileMetadata } from '#lib/types/fileMetadata.js';

const isFileMetadata = (value: object): value is FileMetadata =>
	'filename' in value && typeof value.filename === 'string' && 'address' in value && typeof value.address === 'string';

// Finds all file metadata in the given data, no matter how deeply it is nested.
const findFiles = (value: unknown): FileMetadata[] => {
	if (value === null || typeof value !== 'object') return [];
	if (isFileMetadata(value)) return value.address ? [value] : [];
	return Object.values(value).flatMap(findFiles);
};

/** Copies all files referenced in the given document data in storage and updates the data to reference the copies.
 *
 * Modifies documentData. Returns a function which deletes the copies again. If any copy fails, the others are deleted and an error is thrown.
 */
export const duplicateFiles = async (documentData: object) => {
	const copiedAddresses: string[] = [];

	const deleteCopies = async () => {
		await Promise.allSettled(copiedAddresses.map((address) => bucket.file(address).delete({ ignoreNotFound: true })));
	};

	// Wait for all copies to settle, so none are still running if the others must be deleted.
	const results = await Promise.allSettled(
		findFiles(documentData).map(async (file) => {
			const folder = file.address.slice(0, file.address.lastIndexOf('/') + 1);
			// Course names can contain slashes, which would otherwise be interpreted as folders.
			const address = createFileAddress(folder, file.filename.replaceAll('/', '-'));

			await bucket.file(file.address).copy(bucket.file(address));

			copiedAddresses.push(address);
			file.address = address;
		})
	);

	const failed = results.find((result) => result.status === 'rejected');
	if (failed) {
		await deleteCopies();
		throw failed.reason;
	}

	return deleteCopies;
};
