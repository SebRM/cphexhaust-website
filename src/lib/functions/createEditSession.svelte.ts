import { onMount } from 'svelte';
import { beforeNavigate } from '$app/navigation';
import { clearPendingUploads, createFileSaver } from './fileUpload';

export function createEditSession<T>(initialData: T, saveFunction: (data: T) => Promise<void>) {
	// Create stateful copies of the incoming initial data.
	let original = $state(structuredClone(initialData));
	let data = $state(structuredClone(initialData));

	const saveWithFiles = createFileSaver(initialData);

	// Derive whether changes have been made by comparing the original and edited data
	let changesMade = $derived(JSON.stringify(original) !== JSON.stringify(data));

	// Prompt the user if they try to leave the page with unsaved changes on close or reload tab
	onMount(() => {
		const beforeUnload = (event: BeforeUnloadEvent) => {
			if (!changesMade) return;

			event.preventDefault();
			event.returnValue = ''; // Deprecated but still required for some browsers
		};

		window.addEventListener('beforeunload', beforeUnload);

		return () => {
			window.removeEventListener('beforeunload', beforeUnload);
			clearPendingUploads(); // Pending uploads must not be carried over to the next page.
		};
	});

	// Prompt the user if they try to leave the page with unsaved changes on navigation
	beforeNavigate((navigation) => {
		if (navigation.shallow && navigation.type === 'goto') return;
		if (!changesMade) return;

		if (!confirm('OBS! Alle ugemte ændringer vil gå tabt!\nEr du sikker på, du vil forlade siden?')) {
			navigation.cancel();
		}
	});

	// Throws if saving fails, in which case the changes remain marked as unsaved.
	async function save() {
		// Changes made while saving are not part of the snapshot, so they remain marked as unsaved.
		const snapshot = $state.snapshot(data) as T;
		await saveWithFiles(snapshot, () => saveFunction(snapshot));
		original = structuredClone(snapshot);
	}

	// Getters are required to ensure that the reactive statements in the consuming component are triggered when these values change.
	return {
		get changesMade() {
			return changesMade;
		},
		data,
		save
	};
}
