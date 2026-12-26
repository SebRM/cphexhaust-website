<script lang="ts">
	import type { FileMetadata } from '#lib/types/fileMetadata.js';

	import { registerUpload, registerDeletion, uploadFile, deleteFile } from '#lib/functions/fileUpload.ts';
	import { createFileAddress } from '#lib/functions/createFileAddress.ts';

	interface Props {
		label?: string;
		file?: FileMetadata;
		path?: string;
		accept?: string;
	}

	let { label, file: fileMetadata = $bindable(), path, accept }: Props = $props();

	// Define empty file metadata
	const emptyFileMetadata = {
		filename: '',
		address: '',
		type: '',
		size: 0
	};

	let input: HTMLInputElement;

	let oldAddress = $state.snapshot(fileMetadata?.address);

	// Functions to remove pending file actions when they are replaced:
	// These will be returned by registerUpload() and registerDeletion() but should do nothing by default.
	let removeUploader = () => {};
	let removeDeleter = () => {};

	const clickInput = () => {
		input.click();
	};

	const handleChange = () => {
		const file = input.files?.item(0);

		if (file) {
			// Make file an empty file if the property is undefined.
			if (!fileMetadata) {
				fileMetadata = emptyFileMetadata;
			}

			// If an existing file is pending for upload or one is set to deletion, remove the action from the registry.
			removeUploader();
			removeDeleter();

			// Update file metadata
			fileMetadata.filename = file.name;
			fileMetadata.type = file.type;
			fileMetadata.size = file.size;

			// Set address for upload to storage
			fileMetadata.address = createFileAddress(path ?? 'uploads/', file.name);

			// Register the file to be uploaded and old file to be deleted and set removers for replacement.
			const address = fileMetadata.address; // Neccessary to avoid trying to read unknown properties at save time.
			removeUploader = registerUpload(async () => {
				await uploadFile(address, file);

				// This file is now the "current" one in storage.
				oldAddress = address;
			});

			// The upload changes oldAddress before deletions run, so the address to delete must be stored now.
			const addressToDelete = oldAddress;
			if (addressToDelete) {
				removeDeleter = registerDeletion(() => deleteFile(addressToDelete));
			}
		} else {
			fileMetadata = emptyFileMetadata;
		}
	};
</script>

<label>
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<input type="file" hidden bind:this={input} onchange={handleChange} accept={accept ?? ''} />

	<button onclick={clickInput} class="file-field">
		<span class="material-icons-round">attach_file</span>
		<span class="filename">{fileMetadata?.filename ?? 'Vælg fil...'}</span>
	</button>
</label>

<style lang="scss">
	label {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;

		.file-field {
			box-sizing: content-box;
			border: 1px solid var(--theme-light);
			border-radius: 0.3rem;
			padding-right: 0.5rem;
			height: 2rem;
			min-width: 11.25rem; // One TextField
			max-width: calc(2 * 10.75rem + 1.5rem + 2rem + 2px); // Two TextFields with 2rem between
			cursor: pointer;
			background-color: white;

			display: flex;
			justify-content: left;
			align-items: center;

			&:active,
			&:focus {
				border-color: var(--theme-dark);
				outline: 1px solid var(--theme-dark);
			}

			.material-icons-round {
				font-size: 1.25rem;
				margin: 0 0.125rem;
			}

			.filename {
				overflow: hidden;
				white-space: nowrap;
				text-overflow: ellipsis;
			}
		}
	}
</style>
