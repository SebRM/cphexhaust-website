<script lang="ts" generics="T extends object">
	import Button from '#lib/components/admin/ui/Button.svelte';
	import ListHeader from './ListHeader.svelte';
	import ListItem from './ListItem.svelte';
	import { findVisibleNeighbour } from '#lib/functions/findVisibleNeighbour.ts';
	import { getNestedProperty } from '#lib/functions/getNestedProperty.ts';
	import type { ListItemBase, NestedKeyOf } from '#lib/types/NestedKeyOf.js';

	interface Props<T extends object> {
		listItems: (T & ListItemBase)[];
		displayKeys: NestedKeyOf<T>[];
		headings: string[];
		// The number of columns shown on narrow screens. The rest are hidden in ListHeader and ListItem.
		narrowColumns?: number;
		deleteListItem?: (id: string) => Promise<void>;
		setItemOrder?: (id: string, order: number) => Promise<void>;
		duplicateListItem?: (id: string) => Promise<{ id: string; order?: number }>;
		// Adjusts the copy of a duplicated item before it is added to the list.
		prepareDuplicate?: (copy: T & ListItemBase) => T & ListItemBase;
		createListItem?: () => Promise<{ id: string; order: number }>;
		editListItem: (index: number) => Promise<void>;
		// Used instead of adding an empty item, when the user has to choose something first.
		openCreate?: () => void;
		// Decides whether an item is deleted, eg. by asking the user.
		confirmDeletion?: (item: T & ListItemBase) => boolean;
		canDuplicate?: boolean;
		isVisible?: (item: T & ListItemBase) => boolean;
	}

	let {
		listItems = $bindable(),
		displayKeys,
		headings,
		narrowColumns = 1,
		deleteListItem,
		setItemOrder,
		duplicateListItem,
		prepareDuplicate = (copy) => copy,
		createListItem,
		editListItem,
		openCreate,
		confirmDeletion = () => confirm('Er du sikker på, du vil slette denne indgang?'),
		canDuplicate = true,
		isVisible = () => true
	}: Props<T> = $props();

	const deleteItem = async (index: number) => {
		// Get the item
		const item = listItems[index];

		if (!confirmDeletion(item)) return;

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
		const newIndex = findVisibleNeighbour(listItems, index, dir, isVisible);
		if (newIndex === -1) return;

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

	let duplicating = false;

	const duplicateItem = async (index: number) => {
		if (duplicating) return;

		// Get a deep clone of the item, so nested objects are not shared with the original.
		const item = prepareDuplicate($state.snapshot(listItems[index]) as T & ListItemBase);

		if (!duplicateListItem || !item.id) {
			listItems.splice(index + 1, 0, item);
			return;
		}

		// The copy is not shown until it has its own id. Otherwise deleting it right away would delete the original.
		duplicating = true;
		try {
			const newListItem = await duplicateListItem(item.id);

			// The original can have been moved or deleted in the meantime.
			const originalIndex = listItems.findIndex(({ id }) => id === item.id);
			const newIndex = originalIndex === -1 ? listItems.length : originalIndex + 1;
			listItems.splice(newIndex, 0, { ...item, ...newListItem });
		} catch (err) {
			console.error(err);
		} finally {
			duplicating = false;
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
	<div class="list-grid" style={`--column-count: ${headings.length}; --narrow-column-count: ${narrowColumns}`}>
		<ListHeader {headings} {narrowColumns} />

		{#if !listItems.some(isVisible)}
			<div class="empty">
				<span>Listen er tom</span>
			</div>
		{/if}

		{#each listItems as listItem, i}
			{#if isVisible(listItem)}
				<ListItem
					{narrowColumns}
					displayValues={displayKeys.map((key) => getNestedProperty(key, listItem))}
					editAction={() => editListItem(i)}
					reorderAction={(dir) => reorderItem(i, dir)}
					deleteAction={() => deleteItem(i)}
					duplicateAction={canDuplicate ? () => duplicateItem(i) : undefined}
				/>
			{/if}
		{/each}
	</div>

	<div class="bottom-bar">
		<Button onclick={openCreate ?? createItem} buttonColor="var(--theme-contrast)" textColor="var(--theme-contrast)">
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

		.empty {
			padding: 0.5rem;
		}
	}

	.bottom-bar {
		display: flex;
		flex-flow: row nowrap;
		justify-content: end;
		margin: 0.5rem 0.5rem 0.5rem 0;
		gap: 2rem;
	}

	@media only screen and (max-width: 767px) {
		.list {
			box-sizing: border-box;
			width: 100%;

			.list-grid {
				width: 100%;
				grid-template-columns: repeat(var(--narrow-column-count), minmax(0, auto)) max-content;
				column-gap: 0.5rem;
			}
		}
	}
</style>
