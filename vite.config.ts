import adapter from '@sveltejs/adapter-node';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

// SvelteKit refuses to start without this variable. A dummy value lets the tests run without a .env file.
if (process.env.VITEST) process.env.PUBLIC_GCS_BUCKET_URL = 'https://storage.test/';

export default defineConfig({
	plugins: [
		sveltekit({
			// Consult https://kit.svelte.dev/docs/integrations#preprocessors
			// for more information about preprocessors
			preprocess: vitePreprocess(),

			// adapter-auto only supports some environments, see https://kit.svelte.dev/docs/adapter-auto for a list.
			// If your environment is not supported or you settled on a specific environment, switch out the adapter.
			// See https://kit.svelte.dev/docs/adapters for more information about adapters.
			adapter: adapter()
		})
	],
	preview: {
		allowedHosts: ['localhost', 'trycloudflare.com', 'businesses-boots-clothing-enters.trycloudflare.com']
	},
	ssr: {
		external: ['bcrypt']
	},
	test: {
		include: ['src/**/*.test.ts'],
		environment: 'node',
		setupFiles: ['src/tests/setup.ts'],
		unstubGlobals: true
	}
});
