<script lang="ts">
	interface Props {
		displayValues: (string | number | boolean | undefined)[];
		narrowColumns: number;
		reorderAction: (dir: 'up' | 'down') => void;
		editAction: () => void;
		duplicateAction?: () => void;
		deleteAction: () => void;
	}

	let { displayValues, narrowColumns, reorderAction, editAction, duplicateAction, deleteAction }: Props = $props();

	const randomId = 'edit-' + Math.random().toString();
</script>

<div class="list-item">
	<label for={randomId}>
		{#each displayValues as value, i}
			{#if typeof value === 'string'}
				<span class={['val', { 'wide-only': i >= narrowColumns }]} title={value}>{value}</span>
			{:else if typeof value === 'number'}
				<span class={['val', { 'wide-only': i >= narrowColumns }]} title={Math.round(value).toString()}>
					{Math.round(value).toString()}
				</span>
			{:else if typeof value === 'boolean'}
				<span class={['check material-icons-round', { 'wide-only': i >= narrowColumns }]}>
					{#if value}done{/if}
				</span>
			{:else}
				<span class={{ 'wide-only': i >= narrowColumns }}>&nbsp;</span>
			{/if}
		{/each}
	</label>

	<div class="actions">
		<button title="Flyt op" onclick={() => reorderAction('up')} class="up">
			<span class="material-icons-round">arrow_upward</span>
		</button>
		<button title="Flyt ned" onclick={() => reorderAction('down')} class="down">
			<span class="material-icons-round">arrow_downward</span>
		</button>
		<button title="Redigér" onclick={editAction} id={randomId}><span class="material-icons-round">edit</span></button>
		{#if duplicateAction}
			<button title="Duplikér" onclick={duplicateAction}><span class="material-icons-round">content_copy</span></button>
		{/if}
		<button title="Slet" onclick={deleteAction} class="delete"><span class="material-icons-round">delete</span></button>
	</div>
</div>

<style lang="scss">
	.list-item {
		height: 2rem;
		align-items: center;
		display: grid;
		grid-template-columns: subgrid;
		grid-column: 1 / -1;

		padding: 0 0.5rem;
		border-bottom: 1px solid var(--theme-light);

		label {
			display: grid;
			grid-template-columns: subgrid;
			grid-column: 1 / -2; // all columns except actions
			cursor: pointer;
		}
	}

	.val {
		min-width: 2rem;
		max-width: 10rem;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}

	.check {
		text-align: center;
		min-width: 0;
	}

	.actions {
		display: flex;
		flex-flow: row nowrap;
		justify-content: right;
		align-items: center;
		gap: 0.5rem;

		button {
			background-color: white;
			border: none;
			color: black;

			display: flex;
			align-items: center;

			&:hover {
				color: var(--theme-contrast);
				cursor: pointer;
				text-decoration: none;
			}
		}

		button.delete:hover {
			color: red;
		}

		button.down {
			margin-right: 1.5rem;
		}
	}

	/*
	.list-item,
	label {
		height: 2rem;
		display: flex;
		flex-flow: row nowrap;
		align-items: center;
		gap: 2rem;
	}

	.list-item {
		border-bottom: 1px solid var(--theme-light);

		padding: 0 0.5rem;

		

		.field {
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		

		
	}
*/

	/* Hides the up and down buttons on first and last element. */
	.list-item:nth-last-child(1) > .actions > .down {
		display: none;
	}

	.list-item:nth-last-child(1) > .actions > .up {
		margin-right: 3.5rem;
	}

	/* For some reason first index is 2 */
	.list-item:nth-child(2) > .actions > .up {
		display: none;
	}

	.list-item:nth-child(2) > .actions > .down {
		margin-left: 2rem;
	}

	@media only screen and (max-width: 767px) {
		.wide-only {
			display: none;
		}

		.val {
			max-width: none;
		}
	}
</style>
