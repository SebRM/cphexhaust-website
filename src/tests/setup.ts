import { beforeEach, vi } from 'vitest';

// Runs before every test file. Replaces everything that could reach production, so tests can never read or change live data.
// Firestore and storage are replaced with in-memory versions, and network requests fail unless a test stubs fetch itself.

vi.mock('#lib/server/firestore.ts', async () => ({ db: (await import('./fakeFirestore')).db }));
vi.mock('#lib/server/storage.ts', async () => ({ bucket: (await import('./fakeStorage')).bucket }));

vi.mock('$app/env/public', () => ({
	PUBLIC_GCS_BUCKET: 'test-bucket',
	PUBLIC_GCS_BUCKET_URL: 'https://storage.test/'
}));

vi.mock('$app/env/private', () => ({ DATAFORDELER_API_KEY: 'secret-test-key', K_SERVICE: '' }));

beforeEach(async () => {
	(await import('./fakeFirestore')).reset();
	(await import('./fakeStorage')).reset();

	vi.stubGlobal('fetch', async (input: string | URL | Request) => {
		throw new Error(`Unexpected network request in test: ${input instanceof Request ? input.url : input}`);
	});
});
