<!-- Shows details about a chosen file and lets the user rename, open, replace or delete it. -->
<script lang="ts">
	import type { FileMetadata } from '#lib/types/fileMetadata.js';

	import { formatFileSize, splitFilename } from '#lib/functions/filenames.ts';
	import { download, getFileLink, isViewable } from '#lib/functions/files.ts';
	import { isUploadPending } from '#lib/functions/fileUpload.ts';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import Button from '#lib/components/admin/ui/Button.svelte';

	interface Props {
		file: FileMetadata;
		replace?: () => void;
		remove?: () => void;
		close: () => void;
	}

	let { file = $bindable(), replace, remove, close }: Props = $props();

	let extension = $derived(splitFilename(file.filename).extension);
	let viewable = $derived(isViewable(file));
	let pending = $derived(isUploadPending(file.address));

	// The text in the name field. Can be empty while typing, unlike the actual filename.
	let name = $derived(splitFilename(file.filename).name);

	const rename = (newName: string | undefined = '') => {
		name = newName;
		// Files without a name can't be downloaded, so the previous name is kept.
		if (newName.trim()) file.filename = newName + extension;
	};

	const open = async () => {
		if (viewable) {
			window.open(getFileLink(file), '_blank', 'noopener');
			return;
		}

		try {
			await download(file);
		} catch (error) {
			console.error(error);
			alert('Filen kunne ikke hentes. Prøv igen senere.');
		}
	};
</script>

<Popup {close}>
	<Subtitle>Redigér fil</Subtitle>

	<div class="content">
		<div>
			<div class="name">
				<TextField label="Navn ved download" bind:value={() => name, rename} />
				<span class="extension">{extension}</span>
			</div>
			{#if !name.trim()}
				<p class="error">Filen skal have et navn. Det tidligere navn beholdes.</p>
			{/if}
		</div>

		<dl>
			<dt>Adresse</dt>
			<dd>{file.address}</dd>
			<dt>Størrelse</dt>
			<dd>{formatFileSize(file.size ?? 0)}</dd>
			<dt>Filtype</dt>
			<dd>{file.type || 'Ukendt'}</dd>
		</dl>

		<div class="buttons">
			<Button
				buttonColor={pending ? 'gray' : 'var(--theme-dark)'}
				textColor={pending ? 'gray' : 'var(--theme-dark)'}
				onclick={open}
				disabled={pending}
			>
				{#if pending}
					Gem for at åbne filen
				{:else}
					{viewable ? 'Åbn fil' : 'Download fil'}
				{/if}
			</Button>
			{#if replace}
				<Button buttonColor="var(--theme-contrast)" textColor="var(--theme-contrast)" onclick={replace}>
					Erstat fil
				</Button>
			{/if}
			{#if remove}
				<Button buttonColor="#c00000" textColor="#c00000" onclick={remove}>Slet fil</Button>
			{/if}
		</div>

		<p class="note">Ændringer træder først i kraft, når du gemmer siden.</p>
	</div>
</Popup>

<style lang="scss">
	.content {
		display: flex;
		flex-flow: column nowrap;
		gap: 1.5rem;
		max-width: 32rem;
		margin-top: 1rem;
	}

	.name {
		display: flex;
		align-items: end;
		gap: 0.5rem;

		// Let the name field fill the popup.
		> :global(label) {
			flex: 1;
			min-width: 0;
		}

		.extension {
			line-height: 2rem;
		}
	}

	.error {
		color: #c00000;
		margin: 0.5rem 0 0 0;
	}

	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.5rem 1.5rem;

		dt {
			font-weight: bold;
		}

		dd {
			overflow-wrap: anywhere;
		}
	}

	.buttons {
		display: flex;
		flex-flow: row wrap;
		gap: 0.5rem;
	}

	.note {
		margin: 0;
	}
</style>
