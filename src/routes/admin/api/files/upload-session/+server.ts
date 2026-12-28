import { json } from '@sveltejs/kit';
import { bucket } from '#lib/server/storage.ts';

// Creates an address where the browser can upload a file directly to storage. Used for files that are too large to be
// sent through this server. Anyone with the address can upload that one file to it, so it is only given to admins.
export async function POST({ request }) {
	const { address, type } = await request.json();

	if (typeof address !== 'string' || !address) {
		return json({ error: 'No address supplied' }, { status: 400 });
	}

	const [url] = await bucket.file(address).createResumableUpload({
		// Allows uploads from this website, regardless of the CORS rules of the bucket.
		origin: request.headers.get('origin') ?? undefined,
		metadata: { contentType: type || 'application/octet-stream' }
	});

	return json({ url });
}
