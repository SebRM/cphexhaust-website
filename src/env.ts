import { defineEnvVars } from '@sveltejs/kit/env';

// SvelteKit 3 only exposes environment variables that are declared here.
// Missing dynamic values fall back to '' (storage.ts falls back to the 'cet-website' bucket in that case).
export const variables = defineEnvVars({
	// Vite requires $ to be escaped as \$ in .env and removes the backslashes. Node's --env-file, used in production,
	// keeps them, so they are removed here. A bcrypt hash never contains backslashes itself.
	ADMIN_PASSWORD_HASH: { schema: (input) => (input ?? '').replaceAll('\\$', '$') },
	// API key for Datafordeler, used to get elevations for courses.
	DATAFORDELER_API_KEY: { schema: (input) => input ?? '' },
	// Set by Cloud Run itself, so it tells whether the website runs there.
	K_SERVICE: { schema: (input) => input ?? '' },
	PUBLIC_GCS_BUCKET: { public: true, schema: (input) => input ?? '' },
	// Static: inlined at build time, so it must be set when running `npm run build`.
	PUBLIC_GCS_BUCKET_URL: { public: true, static: true }
});
