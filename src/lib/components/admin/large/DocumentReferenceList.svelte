<script lang="ts">
	import List from '#lib/components/admin/large/List.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import { createDocumentReferenceList } from '#lib/functions/createDocumentReferenceList.svelte.ts';
	import type { ListItemBase, NestedKeyOf } from '#lib/types/NestedKeyOf.js';

	interface Props {
		ids: string[];
		collection: string;
		fields: string[];
		displayKeys: string[];
		headings: string[];
		narrowColumns?: number;
		label: string;
		loadingText?: string;
		popupLabel?: string;
		optionLabel: (document: any) => string;
		editDocument?: (document: any) => void;
	}

	let {
		ids = $bindable(),
		collection,
		fields,
		headings,
		narrowColumns,
		displayKeys,
		label,
		loadingText = 'Henter...',
		popupLabel = 'Vælg',
		optionLabel,
		editDocument
	}: Props = $props();

	const documents = createDocumentReferenceList<any>(
		() => collection,
		() => fields,
		ids
	);

	let editingIndex = $state<number | null>(null);

	$effect(() => {
		if (!documents.initialized) return;

		ids = documents.getIds();
	});

	const editListItem = async (index: number) => {
		editingIndex = index;
	};
</script>

<p><b>{label}</b></p>

{#await documents.load()}
	<p>{loadingText}</p>
{:then _}
	<List bind:listItems={documents.selectedDocuments} {headings} {narrowColumns} {displayKeys} {editListItem} />
{/await}

{#if editingIndex !== null}
	<Popup
		close={() => {
			editingIndex = null;
		}}
	>
		{const document = $derived(documents.selectedDocuments[editingIndex])}
		{const options = $derived(
			documents.allDocuments.map((document) => ({
				value: document,
				label: optionLabel(document)
			}))
		)}

		<div class="popup-contents">
			<SelectField label={popupLabel} bind:value={documents.selectedDocuments[editingIndex]} {options} />

			{#if editDocument && document}
				<Button buttonColor="var(--theme-light)" textColor="var(--theme-dark)" onclick={() => editDocument(document)}>
					<span class="material-icons-round">open_in_new</span>
					&nbsp; Redigér
				</Button>
			{/if}
		</div>
	</Popup>
{/if}

<style lang="scss">
	.popup-contents {
		display: flex;
		flex-flow: column wrap;
		gap: 0.5rem;
		align-items: start;
	}
</style>
