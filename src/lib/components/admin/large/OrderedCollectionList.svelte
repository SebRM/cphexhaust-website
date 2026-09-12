<script lang="ts" generics="T extends object">
	import List from '$lib/components/admin/large/List.svelte';
	import { goto } from '$app/navigation';
	import { orderedCollections } from '$lib/objects/orderedCollections';

	type Primitive = string | number | boolean | undefined;

	type NestedKeyOf<T> = {
		[K in keyof T & string]: T[K] extends Primitive
			? K
			: T[K] extends readonly (infer U)[]
				? `${K}.${number}` | (U extends object ? `${K}.${number}.${NestedKeyOf<U>}` : never)
				: T[K] extends object
					? K | `${K}.${NestedKeyOf<T[K]>}`
					: K;
	}[keyof T & string];

	interface Props<T extends object> {
		listItems: T[];
		displayKeys: NestedKeyOf<T>[];
		headings: string[];
		collection: 'courses' | 'pages' | 'maps' | 'points';
	}

	let { listItems = $bindable(), displayKeys, headings, collection }: Props<T> = $props();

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
	{headings}
	{displayKeys}
	deleteListItem={deleteDocument}
	setItemOrder={setDocumentOrder}
	duplicateListItem={duplicateDocument}
	createListItem={() => duplicateDocument('new')}
	editListItem={(i: number) => goto(`/admin/${orderedCollections[collection]?.adminLink}/${listItems[i].id}`)}
/>
