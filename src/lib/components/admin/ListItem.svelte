<script lang="ts">
	interface Props {
		displayFields: (string | boolean)[];
		widths: number[];
		reorderAction: (dir: 'up' | 'down') => void;
		editLink: string;
		duplicateAction: () => void;
		deleteAction: () => void;
	}

	let { displayFields, widths, reorderAction, editLink, duplicateAction, deleteAction }: Props = $props();
</script>

<div class="list-item">
	{#each displayFields as field, i}
		{#if typeof field === 'string'}
			<span style={`width: ${widths[i]}rem`} class="field" title={field}>{field}</span>
		{:else}
			<span style={`width: ${widths[i]}rem`} class="check material-icons-round">
				{#if field}done{/if}
			</span>
		{/if}
	{/each}

	<div class="actions">
		<button title="Flyt op" onclick={() => reorderAction('up')} class="up">
			<span class="material-icons-round">arrow_upward</span>
		</button>
		<button title="Flyt ned" onclick={() => reorderAction('down')} class="down">
			<span class="material-icons-round">arrow_downward</span>
		</button>
		<a title="Redigér" href={editLink} class="edit"><span class="material-icons-round">edit</span></a>
		<button title="Duplikér" onclick={duplicateAction}><span class="material-icons-round">content_copy</span></button>
		<button title="Slet" onclick={deleteAction} class="delete"><span class="material-icons-round">delete</span></button>
	</div>
</div>

<style lang="scss">
	.list-item {
		height: 2rem;
		display: flex;
		flex-flow: row nowrap;
		align-items: center;
		gap: 2rem;

		border-bottom: 1px solid var(--theme-light);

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

			a.edit,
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

	/* Hides the up and down buttons on first and last element. For some reason first index is 2 */
	.list-item:last-child > .actions > .down {
		display: none;
	}

	.list-item:last-child > .actions > .up {
		margin-right: 3.5rem;
	}

	.list-item:nth-child(2) > .actions > .up {
		display: none;
	}

	.list-item:nth-child(2) > .actions > .down {
		margin-left: 2rem;
	}
</style>
