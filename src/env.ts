import { defineEnvVars } from '@sveltejs/kit/env';

// SvelteKit 3 only exposes environment variables that are declared here.
// Missing dynamic values fall back to '' (storage.ts falls back to the 'cet-website' bucket in that case).
export const variables = defineEnvVars({
	ADMIN_PASSWORD_HASH: { schema: (input) => input ?? '' },
	// API key for Datafordeler, used to get elevations for courses.
	DATAFORDELER_API_KEY: { schema: (input) => input ?? '' },
	PUBLIC_GCS_BUCKET: { public: true, schema: (input) => input ?? '' },
	// Static: inlined at build time, so it must be set when running `npm run build`.
	PUBLIC_GCS_BUCKET_URL: { public: true, static: true }
});
