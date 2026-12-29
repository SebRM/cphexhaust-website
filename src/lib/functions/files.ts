import { PUBLIC_GCS_BUCKET_URL } from '$app/env/public';
import type { FileMetadata } from '#lib/types/fileMetadata.js';

export const getFileLink = (fileMetadata: FileMetadata) => {
	return PUBLIC_GCS_BUCKET_URL + fileMetadata.address;
};

// Whether browsers can show the given file themselves instead of downloading it.
export const isViewable = (fileMetadata: FileMetadata) =>
	/^(image\/.+|application\/pdf|text\/plain)$/.test(fileMetadata.type);

// Downloads the given file in the browser.
export const download = async (fileMetadata: FileMetadata) => {
	if (!fileMetadata || !fileMetadata?.filename || !fileMetadata?.address) {
		alert(`Filen eksisterer ikke. Vi arbejder på at få den klar!`);
		return;
	}
	const fileUrl = getFileLink(fileMetadata);

	// Gets a copy of the file to browser memory
	const response = await fetch(fileUrl);
	if (!response.ok) throw new Error(`Filen kunne ikke hentes (fejlkode ${response.status}).`);
	saveToComputer(await response.blob(), fileMetadata.filename);
};

// Downloads a file that is already in the memory of the browser.
export const saveToComputer = (blob: Blob, filename: string) => {
	// Register a url to the file / blob
	const objectUrl = URL.createObjectURL(blob);

	// Create a link element pointing to the file download.
	const a = document.createElement('a');
	a.href = objectUrl;
	a.download = filename;

	// Creates a link element and click it, then remove it again. This triggers the download.
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);

	// Cleanup
	URL.revokeObjectURL(objectUrl);
};
