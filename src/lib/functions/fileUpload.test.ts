import { beforeEach, expect, test, vi } from 'vitest';
import { clearFileActions, registerDeletion, registerUpload, saveWithFileActions } from './fileUpload';

// Records the order in which things happen.
let events: string[];
const event = (name: string) => async () => {
	events.push(name);
};

beforeEach(() => {
	events = [];
	clearFileActions();
});

test('uploads files, then saves, then deletes old files', async () => {
	registerDeletion(event('delete'));
	registerUpload(async () => {
		await new Promise((resolve) => setTimeout(resolve, 5));
		events.push('upload');
	});

	await saveWithFileActions(event('save'));

	expect(events).toEqual(['upload', 'save', 'delete']);
});

test('runs each file action only once', async () => {
	registerUpload(event('upload'));
	registerDeletion(event('delete'));

	await saveWithFileActions(event('save'));
	await saveWithFileActions(event('save'));

	expect(events).toEqual(['upload', 'save', 'delete', 'save']);
});

test('does not save or delete anything if an upload fails, and only retries the failed upload', async () => {
	let online = false;
	registerUpload(event('upload A'));
	registerUpload(async () => {
		if (!online) throw new Error('offline');
		events.push('upload B');
	});
	registerDeletion(event('delete'));

	await expect(saveWithFileActions(event('save'))).rejects.toThrow('offline');
	expect(events).toEqual(['upload A']);

	online = true;
	await saveWithFileActions(event('save'));
	expect(events).toEqual(['upload A', 'upload B', 'save', 'delete']);
});

test('keeps old files if saving fails, and deletes them when a retry succeeds', async () => {
	registerDeletion(event('delete'));

	const failingSave = async () => {
		throw new Error('session expired');
	};
	await expect(saveWithFileActions(failingSave)).rejects.toThrow('session expired');
	expect(events).toEqual([]);

	await saveWithFileActions(event('save'));
	expect(events).toEqual(['save', 'delete']);
});

test('does not fail the save if an old file cannot be deleted', async () => {
	const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
	registerDeletion(async () => {
		throw new Error('delete failed');
	});

	await expect(saveWithFileActions(event('save'))).resolves.toBeUndefined();
	expect(consoleError).toHaveBeenCalled();
	consoleError.mockRestore();
});

test('leaves files that are replaced during a save for the next save', async () => {
	await saveWithFileActions(async () => {
		events.push('save');
		registerUpload(event('late upload'));
		registerDeletion(event('late delete'));
	});
	expect(events).toEqual(['save']);

	await saveWithFileActions(event('save'));
	expect(events).toEqual(['save', 'late upload', 'save', 'late delete']);
});

test('does not run file actions that have been removed or cleared', async () => {
	const remove = registerUpload(event('removed upload'));
	remove();
	await saveWithFileActions(event('save'));

	registerUpload(event('cleared upload'));
	registerDeletion(event('cleared delete'));
	clearFileActions();
	await saveWithFileActions(event('save'));

	expect(events).toEqual(['save', 'save']);
});
