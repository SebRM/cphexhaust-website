import { json } from '@sveltejs/kit';
import { bucket } from '#lib/server/storage.ts';

// Handles file upload requests.
export async function POST({ request }) {
	const formData = await request.formData();

	const file = formData.get('file');

	if (!(file instanceof File)) {
		return json({ error: 'No file supplied' }, { status: 400 });
	}

	const address = formData.get('address');

	if (typeof address !== 'string') {
		return json({ error: 'No address supplied' }, { status: 400 });
	}

	const buffer = Buffer.from(await file.arrayBuffer());

	await bucket.file(address).save(buffer, {
		contentType: file.type
	});

	return json({ success: true });
}

// Handles file deletion requests.
export async function DELETE({ request }) {
	const { address } = await request.json();

	await bucket.file(address).delete({
		ignoreNotFound: true
	});

	return json({ success: true });
}
