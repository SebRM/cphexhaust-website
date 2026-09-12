<script lang="ts" generics="T extends object">
	import Button from '$lib/components/admin/ui/Button.svelte';
	import ListHeader from './ListHeader.svelte';
	import ListItem from './ListItem.svelte';
	import { getNestedProperty } from '$lib/functions/getNestedProperty';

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

	type ListItemBase = {
		id?: string;
		order?: number;
	};

	interface Props<T extends object> {
		listItems: (T & ListItemBase)[];
		displayKeys: NestedKeyOf<T>[];
		headings: string[];
		deleteListItem?: (id: string) => Promise<void>;
		setItemOrder?: (id: string, order: number) => Promise<void>;
		duplicateListItem?: (id: string) => Promise<{ id: string; order?: number }>;
		createListItem?: () => Promise<{ id: string; order: number }>;
		editListItem: (index: number) => Promise<void>;
	}

	let {
		listItems = $bindable(),
		displayKeys,
		headings,
		deleteListItem,
		setItemOrder,
		duplicateListItem,
		createListItem,
		editListItem
	}: Props<T> = $props();

	const deleteItem = async (index: number) => {
		const confirmDelete = confirm('Er du sikker på, du vil slette denne indgang?');

		if (!confirmDelete) return;

		// Get the item
		const item = listItems[index];

		listItems.splice(index, 1); // Removes element at index i in listItems

		// Call inherited delete function if it exists (to delete in database).
		if (deleteListItem) {
			try {
				if (!item.id) throw new Error('Missing id');
				await deleteListItem(item.id);
			} catch (err) {
				console.error(err);
				// Readd the element if the deletion fails.
				listItems.splice(index, 0, item);
			}
		}
	};

	const reorderItem = async (index: number, dir: 'up' | 'down') => {
		const newIndex = dir === 'up' ? index - 1 : index + 1;

		// Don't move outside the array
		if (newIndex < 0 || newIndex >= listItems.length) return;

		const item = listItems[index];
		const swappedItem = listItems[newIndex];

		// Swap positions
		listItems[index] = swappedItem;
		listItems[newIndex] = item;

		// Swap order values
		let oldOrder = 0;
		if (item.order !== undefined && swappedItem.order !== undefined) {
			oldOrder = item.order;
			item.order = swappedItem.order;
			swappedItem.order = oldOrder;
		}

		// Set the item order in the database
		if (setItemOrder) {
			try {
				if (!item.id || !swappedItem.id || item.order === undefined || swappedItem.order === undefined)
					throw new Error('Missing id or order');
				await setItemOrder(item.id, item.order);
				await setItemOrder(swappedItem.id, swappedItem.order);
			} catch (err) {
				console.error(err);
				// Swap the elements back if the order change fails.
				listItems[index] = item;
				listItems[newIndex] = swappedItem;
				// Also reset the order values
				swappedItem.order = item.order;
				item.order = oldOrder;
			}
		}
	};

	const duplicateItem = async (index: number) => {
		// Get a clone of the item
		const item = { ...listItems[index] };

		// Add identical item after the chosen item.
		listItems.splice(index + 1, 0, item);

		if (duplicateListItem && item.id) {
			try {
				const newListItem = await duplicateListItem(item.id);
				listItems[index + 1] = { ...listItems[index + 1], ...newListItem }; // Update with id and order from response
			} catch (err) {
				console.error(err);
				// Remove the duplicated item if the duplication fails.
				listItems.splice(index + 1, 1);
			}
		}
	};

	const createItem = async () => {
		// Push a new empty object to the ListItems array.
		const newItem = {} as T;
		listItems.push(newItem);

		if (createListItem) {
			try {
				const newListItem = await createListItem();
				// Update newly added list item with id and order from database.
				listItems[listItems.length - 1] = { ...listItems[listItems.length - 1], ...newListItem };

				// Edit last indexed item.
				editListItem(listItems.length - 1);
			} catch (err) {
				console.error(err);
				// Remove the created item if the creation fails.
				listItems.pop();
			}
		} else {
			// Edit last indexed item.
			editListItem(listItems.length - 1);
		}
	};

	//$inspect(listItems);
</script>

<div class="list">
	<div class="list-grid" style={`--column-count: ${headings.length}`}>
		<ListHeader {headings} />

		{#each listItems as listItem, i}
			<ListItem
				displayValues={displayKeys.map((key) => getNestedProperty(key, listItem))}
				editAction={() => editListItem(i)}
				reorderAction={(dir) => reorderItem(i, dir)}
				deleteAction={() => deleteItem(i)}
				duplicateAction={() => duplicateItem(i)}
			/>
		{/each}
	</div>

	<div class="bottom-bar">
		<Button onclick={createItem} buttonColor="var(--theme-contrast)" textColor="var(--theme-contrast)">
			<span class="material-icons-round">add</span> Tilføj
		</Button>
	</div>
</div>

<style lang="scss">
	.list {
		display: flex;
		flex-flow: column nowrap;
		width: fit-content;

		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
		background-color: white;

		.list-grid {
			display: grid;
			width: fit-content;
			grid-template-columns: repeat(var(--column-count), auto) auto;
			column-gap: 2rem;
		}
	}

	.bottom-bar {
		display: flex;
		flex-flow: row nowrap;
		justify-content: end;
		margin: 0.5rem 0.5rem 0.5rem 0;
		gap: 2rem;
	}
</style>
