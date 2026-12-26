// Creates an address for a file in cloud storage. A short random ID is added to the filename, so files with the same name
// don't overwrite each other, eg. createFileAddress('uploads/', 'image.t.png') > 'uploads/image.t-k3x9qa.png'
//
// Characters with a special meaning in links are replaced. The public filename is stored separately and can contain them.
export const createFileAddress = (path: string, originalFilename: string) => {
	const filename = originalFilename.replace(/[#?%]/g, '-');

	// 6 characters (a-z, 0-9) give around 2 billion combinations for each filename.
	const id = Array.from({ length: 6 }, () => Math.floor(Math.random() * 36).toString(36)).join('');

	const extensionIndex = filename.lastIndexOf('.');
	if (extensionIndex === -1) return `${path}${filename}-${id}`;

	return `${path}${filename.slice(0, extensionIndex)}-${id}${filename.slice(extensionIndex)}`;
};
