<script lang="ts" generics="T extends { id: string; editionIds?: string[] }">
	import type { Edition } from '#lib/types/editions.js';
	import List from '#lib/components/admin/large/List.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';
	import { goto } from '$app/navigation';
	import { editionFilter } from '#lib/functions/editionFilter.svelte.ts';
	import { getEditionOptions, matchesEditionFilter } from '#lib/functions/editions.ts';
	import { orderedCollections } from '#lib/objects/orderedCollections.ts';
	import type { NestedKeyOf } from '#lib/types/NestedKeyOf.js';

	interface Props<T extends object> {
		listItems: T[];
		displayKeys: NestedKeyOf<T>[];
		headings: string[];
		narrowColumns?: number;
		collection: 'courses' | 'pages' | 'maps' | 'points' | 'layouts';
		editions?: Edition[]; // Adds a filter for them
	}

	let { listItems = $bindable(), displayKeys, headings, narrowColumns, collection, editions = [] }: Props<T> = $props();

	const deleteDocument = async (id: string) => {
		const response = await fetch(`/admin/api/${collection}/${id}`, {
			method: 'DELETE'
		});

		if (!response.ok) {
			throw new Error('Failed to delete page');
		}
	};

	const setDocumentOrder = async (id: string, order: number) => {
		const response = await fetch(`/admin/api/${collection}/${id}`, {
			method: 'PATCH',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ order })
		});

		if (!response.ok) {
			throw new Error('Failed to update page order');
		}
	};

	const duplicateDocument = async (id: string) => {
		const response = await fetch(`/admin/api/${collection}/${id}`, {
			method: 'POST'
		});

		if (!response.ok) {
			throw new Error('Failed to duplicate page');
		}

		return await response.json();
	};
</script>

{#if editions.length > 1}
	<div class="filter">
		<SelectField
			label="Udgave"
			bind:value={
				() => (editions.some(({ id }) => id === editionFilter.id) ? editionFilter.id : ''),
				(id) => (editionFilter.id = id as string)
			}
			options={[{ value: '', label: 'Alle' }, ...getEditionOptions(editions)]}
		/>
	</div>
{/if}

<List
	bind:listItems
	{headings}
	{narrowColumns}
	{displayKeys}
	deleteListItem={deleteDocument}
	setItemOrder={setDocumentOrder}
	duplicateListItem={duplicateDocument}
	isVisible={(item) => matchesEditionFilter(item, editionFilter.id, editions)}
	createListItem={() => duplicateDocument('new')}
	editListItem={(i: number) => goto(`/admin/${orderedCollections[collection]?.adminLink}/${listItems[i].id}`)}
/>

<style lang="scss">
	.filter {
		width: fit-content;
		min-width: 10rem;
		margin: 0.5rem 0 1rem;
	}
</style>
