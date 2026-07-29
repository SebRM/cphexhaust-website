<script lang="ts">
	interface Props {
		displayValues: (string | number | boolean | undefined)[];
		widths: number[];
		reorderAction: (dir: 'up' | 'down') => void;
		editAction: () => void;
		duplicateAction: () => void;
		deleteAction: () => void;
	}

	let { displayValues, widths, reorderAction, editAction, duplicateAction, deleteAction }: Props = $props();

	const randomId = 'edit-' + Math.random().toString();
</script>

<div class="list-item">
	<label for={randomId}>
		{#each displayValues as value, i}
			{#if typeof value === 'string'}
				<span style={`width: ${widths[i]}rem`} class="field" title={value}>{value}</span>
			{:else if typeof value === 'number'}
				<span style={`width: ${widths[i]}rem`} class="field" title={value.toString()}>{value}</span>
			{:else if typeof value === 'boolean'}
				<span style={`width: ${widths[i]}rem`} class="check material-icons-round">
					{#if value}done{/if}
				</span>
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
		<button title="Duplikér" onclick={duplicateAction}><span class="material-icons-round">content_copy</span></button>
		<button title="Slet" onclick={deleteAction} class="delete"><span class="material-icons-round">delete</span></button>
	</div>
</div>

<style lang="scss">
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

		label {
			cursor: pointer;
		}

		.field {
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		.check {
			text-align: center;
		}

		.actions {
			display: flex;
			flex-flow: row nowrap;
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
	}

	/* Hides the up and down buttons on first and last element. */
	.list-item:nth-last-child(2) > .actions > .down {
		display: none;
	}

	.list-item:nth-last-child(2) > .actions > .up {
		margin-right: 3.5rem;
	}

	/* For some reason first index is 2 */
	.list-item:nth-child(2) > .actions > .up {
		display: none;
	}

	.list-item:nth-child(2) > .actions > .down {
		margin-left: 2rem;
	}
</style>
