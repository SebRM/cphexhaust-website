import type { FileMetadata } from '#lib/types/fileMetadata.js';

const isFileMetadata = (value: object): value is FileMetadata =>
	'filename' in value && typeof value.filename === 'string' && 'address' in value && typeof value.address === 'string';

// Finds all file metadata in the given data, no matter how deeply it is nested.
export const findFiles = (value: unknown): FileMetadata[] => {
	if (value === null || typeof value !== 'object') return [];
	if (isFileMetadata(value)) return value.address ? [value] : [];
	return Object.values(value).flatMap(findFiles);
};
