<script lang="ts">
	import { goto } from '$app/navigation';
	import ListHeader from './ListHeader.svelte';
	import ListItem from './ListItem.svelte';

	interface Props {
		listItems: {
			displayFields: (string | boolean)[];
			id: string;
			editLink: string;
			order: number;
		}[];
		headings: string[];
		widths: number[];
		deleteListItem: (id: string) => Promise<void>;
		setItemOrder: (id: string, order: number) => Promise<void>;
		duplicateListItem: (id: string) => Promise<{ id: string; editLink: string; order: number }>;
		createListItem: () => Promise<{ id: string; editLink: string; order: number }>;
	}

	let {
		listItems: initialItems,
		headings,
		widths,
		deleteListItem,
		setItemOrder,
		duplicateListItem,
		createListItem
	}: Props = $props();

	// Creates a local state copy of the listItems prop.
	// svelte-ignore state_referenced_locally
	let listItems = $state(initialItems);

	const deleteItem = async (id: string) => {
		let confirmDelete = window.confirm('Er du sikker på, du vil slette denne indgang?');

		if (!confirmDelete) return;

		// Gets index of element with id
		const index = listItems.findIndex((item) => item.id === id);

		if (index === -1) return; // Returns if it doesn't exist

		// Get the item
		const item = listItems[index];

		listItems.splice(index, 1); // Removes element at index i in local state array

		//TODO Call inherited delete function to delete in database.
		try {
			await deleteListItem(id);
		} catch {
			// Readd the element if the deletion fails.
			listItems.splice(index, 0, item);
		}
	};

	const reorderItem = async (id: string, dir: 'up' | 'down') => {
		// Gets index of element with id
		const index = listItems.findIndex((item) => item.id === id);

		if (index === -1) return;

		const newIndex = dir === 'up' ? index - 1 : index + 1;

		// Don't move outside the array
		if (newIndex < 0 || newIndex >= listItems.length) return;

		const item = listItems[index];
		const swappedItem = listItems[newIndex];

		// Swap positions
		listItems[index] = swappedItem;
		listItems[newIndex] = item;

		// Swap order values
		const oldOrder = item.order;
		item.order = swappedItem.order;
		swappedItem.order = oldOrder;

		// Set the item order in the database
		try {
			await setItemOrder(item.id, item.order);
			await setItemOrder(swappedItem.id, swappedItem.order);
		} catch {
			// Swap the elements back if the order change fails.
			listItems[index] = item;
			listItems[newIndex] = swappedItem;
			// Also reset the order values
			swappedItem.order = item.order;
			item.order = oldOrder;
		}
	};

	const duplicateItem = async (id: string) => {
		// Gets index of element with id
		const index = listItems.findIndex((item) => item.id === id);

		if (index === -1) return; // Returns if it doesn't exist

		listItems.splice(index, 0, listItems[index]);

		try {
			const newListItem = await duplicateListItem(id);
			listItems[index] = { ...listItems[index], ...newListItem };
		} catch {
			// Remove the duplicated item if the duplication fails.
			listItems.splice(index, 1);
		}
	};

	const createItem = async () => {
		listItems.push({
			displayFields: Array(listItems[0].displayFields.length),
			id: '',
			editLink: '',
			order: listItems[listItems.length - 1].order + 100
		});

		try {
			const newListItem = await createListItem();
			listItems[listItems.length - 1] = { ...listItems[listItems.length - 1], ...newListItem };

			goto(newListItem.editLink);
		} catch {
			// Remove the created item if the creation fails.
			listItems.pop();
		}
	};
</script>

<div class="list">
	<ListHeader {headings} {widths} />

	{#each listItems as listItem}
		<ListItem
			displayFields={listItem.displayFields}
			{widths}
			editLink={listItem.editLink}
			reorderAction={(dir) => reorderItem(listItem.id, dir)}
			deleteAction={() => deleteItem(listItem.id)}
			duplicateAction={() => duplicateItem(listItem.id)}
		/>
	{/each}
</div>

<div class="bottom-bar">
	<button class="bottom-button" onclick={createItem}><span class="material-icons-round">add</span> Tilføj</button>
</div>

<style lang="scss">
	.list {
		display: flex;
		flex-flow: column nowrap;
	}

	.bottom-bar {
		display: flex;
		flex-flow: row nowrap;
		justify-content: end;
		margin-top: 0.5rem;
		height: 2rem;
		gap: 2rem;
	}

	.bottom-button {
		border: 1px solid var(--theme-contrast);
		border-radius: 0.3rem;
		color: var(--theme-contrast);
		background-color: white;
		padding: 0 0.5rem;
		// Make text vertically centered in the button
		display: flex;
		flex-flow: row nowrap;
		align-items: center;

		span {
			vertical-align: middle;
		}

		&:hover {
			cursor: pointer;
			background-color: var(--theme-contrast);
			color: white;
		}
	}
</style>
