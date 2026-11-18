import { Storage } from '@google-cloud/storage';
import { PUBLIC_GCS_BUCKET } from '$app/env/public';

const storage = new Storage();

export const bucket = storage.bucket(PUBLIC_GCS_BUCKET || 'cet-website');
