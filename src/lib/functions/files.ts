import { PUBLIC_GCS_BUCKET_URL } from '$app/env/public';
import type { FileMetadata } from '#lib/types/fileMetadata.js';

export const getFileLink = (fileMetadata: FileMetadata) => {
	return PUBLIC_GCS_BUCKET_URL + fileMetadata.address;
};

// Downloads the given file in the browser.
export const download = async (fileMetadata: FileMetadata) => {
	if (!fileMetadata || !fileMetadata?.filename || !fileMetadata?.address) {
		alert(`Filen eksisterer ikke. Vi arbejder på at få den klar!`);
		return;
	}
	const fileUrl = getFileLink(fileMetadata);

	// Gets a copy of the file to browser memory
	const response = await fetch(fileUrl);
	const blob = await response.blob();

	// Register a url to the file / blob
	const objectUrl = URL.createObjectURL(blob);

	// Create a link element pointing to the file download.
	const a = document.createElement('a');
	a.href = objectUrl;
	a.download = fileMetadata.filename;

	// Creates a link element and click it, then remove it again. This triggers the download.
	document.body.appendChild(a);
	a.click();
	document.body.removeChild(a);

	// Cleanup
	URL.revokeObjectURL(objectUrl);
};
