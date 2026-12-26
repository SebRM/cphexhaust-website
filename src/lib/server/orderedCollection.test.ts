import { describe, expect, test, vi } from 'vitest';
import { count, failNextAdds, read, seed } from '../../tests/fakeFirestore';
import { bucket, files } from '../../tests/fakeStorage';
import { createDocument, deleteDocument, duplicateDocument, getDocuments } from './orderedCollection';

const file = (address: string) => ({ filename: address.split('/').at(-1)!, address, type: '', size: 1 });

describe('duplicateDocument', () => {
	const original = {
		name: '6 km',
		order: 100,
		startPoint: [12.5, 55.7],
		gpx: file('uploads/courses/6 km.gpx'),
		kml: {},
		pdf: { filename: '', address: '', type: '', size: 0 }
	};

	test('gives the duplicate its own copy of every file', async () => {
		seed('courses', { original });
		files.set('uploads/courses/6 km.gpx', 'route');

		const { id } = await duplicateDocument('courses', 'original');
		const duplicate = read('courses', id)!;

		expect(duplicate.gpx.address).toMatch(/^uploads\/courses\/6 km-[a-z0-9]{6}\.gpx$/);
		expect(files.get(duplicate.gpx.address)).toBe('route');
		expect(files.size).toBe(2);

		// Everything but the address and order is identical, and the original is untouched.
		expect(duplicate).toEqual({ ...original, order: 200, gpx: { ...original.gpx, address: duplicate.gpx.address } });
		expect(read('courses', 'original')).toEqual(original);
	});

	test('copies files nested inside lists', async () => {
		seed('pages', { page: { order: 100, content: [{ type: 'x', files: [file('uploads/a.pdf')] }] } });
		files.set('uploads/a.pdf', 'content');

		const { id } = await duplicateDocument('pages', 'page');

		const { address } = read('pages', id)!.content[0].files[0];
		expect(address).not.toBe('uploads/a.pdf');
		expect(files.get(address)).toBe('content');
	});

	test('does not interpret slashes in filenames as folders', async () => {
		seed('courses', { a: { order: 100, gpx: { ...file('generated/courses/x.gpx'), filename: '6/12 km.gpx' } } });
		files.set('generated/courses/x.gpx', 'route');

		const { id } = await duplicateDocument('courses', 'a');

		expect(read('courses', id)!.gpx.address).toMatch(/^generated\/courses\/6-12 km-[a-z0-9]{6}\.gpx$/);
	});

	test('creates nothing and removes finished copies if a file cannot be copied', async () => {
		seed('courses', { original: { ...original, pdf: file('uploads/missing.pdf') } });
		files.set('uploads/courses/6 km.gpx', 'route');

		await expect(duplicateDocument('courses', 'original')).rejects.toThrow('No such file');

		expect(count('courses')).toBe(1);
		expect([...files.keys()]).toEqual(['uploads/courses/6 km.gpx']);
	});

	test('removes the copies if the document cannot be saved', async () => {
		seed('courses', { original });
		files.set('uploads/courses/6 km.gpx', 'route');
		failNextAdds(new Error('Firestore is down'));

		await expect(duplicateDocument('courses', 'original')).rejects.toThrow('Firestore is down');

		expect([...files.keys()]).toEqual(['uploads/courses/6 km.gpx']);
	});

	test('places the duplicate right after the original', async () => {
		seed('maps', { a: { order: 100 }, b: { order: 200 }, c: { order: 300 } });

		expect((await duplicateDocument('maps', 'a')).order).toBe(150);
		expect((await duplicateDocument('maps', 'c')).order).toBe(400);
	});

	test('fails if the document does not exist', async () => {
		await expect(duplicateDocument('courses', 'missing')).rejects.toThrow('Document not found');
	});
});

describe('deleteDocument', () => {
	test('deletes the document and all its files, but no others', async () => {
		seed('courses', {
			a: { order: 100, gpx: file('uploads/a.gpx'), kml: {}, pdf: file('generated/a.pdf') },
			b: { order: 200, gpx: file('uploads/b.gpx') }
		});
		for (const address of ['uploads/a.gpx', 'generated/a.pdf', 'uploads/b.gpx']) files.set(address, 'content');

		await deleteDocument('courses', 'a');

		expect(read('courses', 'a')).toBeUndefined();
		expect(read('courses', 'b')).toBeDefined();
		expect([...files.keys()]).toEqual(['uploads/b.gpx']);
	});

	test('still deletes the document if a file cannot be deleted', async () => {
		seed('courses', { a: { order: 100, gpx: file('uploads/a.gpx') } });
		const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
		const bucketFile = vi.spyOn(bucket, 'file').mockImplementation(() => {
			throw new Error('Storage is down');
		});

		try {
			await expect(deleteDocument('courses', 'a')).resolves.toBeUndefined();
			expect(read('courses', 'a')).toBeUndefined();
			expect(consoleError).toHaveBeenCalled();
		} finally {
			bucketFile.mockRestore();
			consoleError.mockRestore();
		}
	});
});

describe('createDocument', () => {
	test('places new documents last', async () => {
		expect((await createDocument('maps')).order).toBe(100);
		seed('maps', { last: { order: 250 } });
		expect((await createDocument('maps')).order).toBe(350);
	});
});

describe('getDocuments', () => {
	const documents = { a: { order: 300, name: 'A' }, b: { order: 100, name: 'B' }, c: { order: 200, name: 'C' } };
	const ids = async (...args: Parameters<typeof getDocuments>) => (await getDocuments(...args)).map(({ id }) => id);

	test('sorts by order, or by the given ids if requested', async () => {
		seed('maps', documents);

		expect(await ids('maps')).toEqual(['b', 'c', 'a']);
		expect(await ids('maps', undefined, ['a', 'b'])).toEqual(['b', 'a']);
		expect(await ids('maps', undefined, ['a', 'b'], true)).toEqual(['a', 'b']);
	});

	test('returns all documents when no ids are given', async () => {
		seed('maps', documents);
		expect(await ids('maps', undefined, [], true)).toHaveLength(3);
	});

	test('only returns the requested fields, plus id and order', async () => {
		seed('maps', { a: { order: 100, name: 'A', source: {} } });
		expect(await getDocuments('maps', ['name'])).toEqual([{ id: 'a', order: 100, name: 'A' }]);
	});
});

// The public API uses these functions, so other collections, such as admin_sessions, must never be accessible.
test('refuses collections that are not registered', async () => {
	seed('admin_sessions', { secret: { order: 100 } });

	await expect(getDocuments('admin_sessions')).rejects.toMatch('not an ordered collection');
	await expect(createDocument('admin_sessions')).rejects.toMatch('not an ordered collection');
	await expect(deleteDocument('admin_sessions', 'secret')).rejects.toMatch('not an ordered collection');
	await expect(duplicateDocument('admin_sessions', 'secret')).rejects.toMatch('not an ordered collection');
});
