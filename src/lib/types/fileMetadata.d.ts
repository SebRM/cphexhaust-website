export interface FileMetadata {
	filename: string; // Original filename like 'example.png'
	address: string; // Address in storage like '/uploads/example-581861.png
	type: string; // MIME Type like 'image/png'
	size: number; // Filesize in bytes
}
