import { Storage } from '@google-cloud/storage';
import { env } from '$env/dynamic/public';

const storage = new Storage();

export const bucket = storage.bucket(env.PUBLIC_GCS_BUCKET ?? 'cet-website');
