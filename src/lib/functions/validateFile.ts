import { formatFileSize } from '#lib/functions/filenames.ts';

// Must be lower than BODY_SIZE_LIMIT in the Dockerfile, which also includes the rest of the request.
export const MAX_FILE_SIZE = 20_000_000;

// Checks a file chosen by the user. Returns a message to the user if it can't be used.
// accept has the same format as the accept attribute of file inputs, eg. '.gpx,.kml' or 'image/*'.
export const validateFile = ({ name, type, size }: Pick<File, 'name' | 'type' | 'size'>, accept?: string) => {
	if (size > MAX_FILE_SIZE) return `Filen er for stor. Den må højst fylde ${formatFileSize(MAX_FILE_SIZE)}.`;

	const isAccepted = (pattern: string) => {
		if (pattern.startsWith('.')) return name.toLowerCase().endsWith(pattern.toLowerCase());
		if (pattern.endsWith('/*')) return type.startsWith(pattern.slice(0, -1));
		return type === pattern;
	};

	if (accept && !accept.split(',').some((pattern) => isAccepted(pattern.trim())))
		return `Filen har en forkert filtype. Tilladt: ${accept}`;
};
