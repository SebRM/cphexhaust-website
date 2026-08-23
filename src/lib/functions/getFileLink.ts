import { env } from '$env/dynamic/public';
import type { FileMetadata } from '$lib/types/fileMetadata';

export const getFileLink = (fileMetadata: FileMetadata) => {
	return env.PUBLIC_GCS_BUCKET_URL + fileMetadata.address;
};
