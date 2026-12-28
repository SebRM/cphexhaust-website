<script lang="ts">
	import type { FileMetadata } from '#lib/types/fileMetadata.js';

	import { queueUpload } from '#lib/functions/fileUpload.ts';
	import { validateFile } from '#lib/functions/validateFile.ts';
	import FilePopup from '#lib/components/admin/large/FilePopup.svelte';

	interface Props {
		label?: string;
		file?: FileMetadata;
		path?: string;
		accept?: string;
		canChange?: boolean; // Whether the file can be chosen and deleted here, or only opened and renamed
	}

	let { label, file: fileMetadata = $bindable(), path, accept, canChange = true }: Props = $props();

	const id = $props.id();

	let input: HTMLInputElement;
	let showPopup = $state(false);

	const chooseFile = () => input.click();

	const handleClick = () => {
		if (fileMetadata?.address) showPopup = true;
		else chooseFile();
	};

	const handleChange = () => {
		const file = input.files?.item(0);
		if (!file) return;

		// Otherwise nothing happens if the user removes the file and then chooses the same one again.
		input.value = '';

		const error = validateFile(file, accept);
		if (error) {
			alert(error);
			return;
		}

		fileMetadata = queueUpload(file, path ?? 'uploads/');
	};

	const remove = () => {
		showPopup = false;
		// Must not be undefined, since fields missing from the saved data are kept in the database.
		fileMetadata = { filename: '', address: '', type: '', size: 0 };
	};
</script>

<div class="field">
	{#if label}
		<label id="{id}-label" for={id}><b>{label}</b></label>
	{/if}

	<input type="file" hidden bind:this={input} onchange={handleChange} accept={accept ?? ''} />

	<!-- Without aria-labelledby, screen readers would only read the label and not the filename. -->
	<button
		{id}
		onclick={handleClick}
		class="file-field"
		disabled={!canChange && !fileMetadata?.address}
		aria-labelledby={label ? `${id}-label ${id}` : undefined}
	>
		<span class="material-icons-round">attach_file</span>
		<span class="filename">
			{fileMetadata?.address ? fileMetadata.filename : canChange ? 'Vælg fil...' : 'Ingen fil'}
		</span>
	</button>
</div>

{#if showPopup && fileMetadata?.address}
	<FilePopup
		bind:file={fileMetadata}
		replace={canChange ? chooseFile : undefined}
		remove={canChange ? remove : undefined}
		close={() => (showPopup = false)}
	/>
{/if}

<style lang="scss">
	.field {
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
			color: black; // Same as input fields. Buttons are grey by default.

			display: flex;
			justify-content: left;
			align-items: center;

			&:disabled {
				color: gray;
				cursor: default;
			}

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

	@media only screen and (max-width: 767px) {
		.field .file-field {
			box-sizing: border-box;
			height: calc(2rem + 2px);
			min-width: 0;
			max-width: 100%;
		}
	}
</style>
