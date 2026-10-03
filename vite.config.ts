import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [sveltekit()],
	preview: {
		allowedHosts: ['localhost', 'trycloudflare.com', 'businesses-boots-clothing-enters.trycloudflare.com']
	},
	ssr: {
		external: ['bcrypt']
	}
});
