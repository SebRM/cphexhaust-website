<script lang="ts">
	import List from '$lib/components/admin/large/List.svelte';
	import { goto } from '$app/navigation';
	import { orderedCollections } from '$lib/objects/orderedCollections';
	import type { ListItemData } from '$lib/types/general';

	interface Props {
		listItems: ListItemData[];
		displayKeys: (keyof ListItemData)[];
		headings: string[];
		collection: 'courses' | 'pages';
	}

	let { listItems = $bindable(), displayKeys, headings, collection }: Props = $props();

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

<List
	bind:listItems
	headings={['Titel', 'URL', 'Navigation']}
	displayKeys={['title', 'slug', 'nav']}
	deleteListItem={deleteDocument}
	setItemOrder={setDocumentOrder}
	duplicateListItem={duplicateDocument}
	createListItem={() => duplicateDocument('new')}
	editListItem={(i: number) => goto(`/admin/${orderedCollections[collection]?.danish}/${listItems[i].id}`)}
/>
