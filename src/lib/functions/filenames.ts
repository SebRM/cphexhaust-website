// Splits a filename into its name and extension, eg. 'image.t.png' > { name: 'image.t', extension: '.png' }
export const splitFilename = (filename: string) => {
	const extensionIndex = filename.lastIndexOf('.');
	if (extensionIndex === -1) return { name: filename, extension: '' };

	return { name: filename.slice(0, extensionIndex), extension: filename.slice(extensionIndex) };
};

// Formats a number of bytes for display, eg. 1234567 > '1,2 MB'
export const formatFileSize = (bytes: number) => {
	const units = ['B', 'kB', 'MB', 'GB'];

	let size = bytes;
	let unit = 0;
	// Compare the rounded size, so 999.999 bytes becomes '1 MB' and not '1.000 kB'.
	while (Math.round(size * 10) / 10 >= 1000 && unit < units.length - 1) {
		size /= 1000;
		unit++;
	}

	return `${size.toLocaleString('da-DK', { maximumFractionDigits: 1 })} ${units[unit]}`;
};
