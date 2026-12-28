<script lang="ts">
	import type { ContentBlock } from '#lib/types/blocks.js';
	import { availableContentBlocks } from '#lib/objects/availableContentBlocks.ts';
	import type { Component } from 'svelte';

	interface Props {
		block: ContentBlock;
		moveBlockUp: () => void;
		moveBlockDown: () => void;
		deleteBlock: () => void;
		duplicateBlock: () => void;
	}

	let { block = $bindable(), moveBlockUp, moveBlockDown, duplicateBlock, deleteBlock }: Props = $props();

	let availableBlock = $derived(availableContentBlocks[block.type]);
	let EditorComponent = $derived(availableBlock.editComponent as Component<{ block: ContentBlock }>);

	let editorVisible = $state(true); // By default make the block specific editor visible
</script>

<div class="block-editor">
	<div class="top-bar">
		<label class="left">
			<span class="material-icons-round">{availableBlock.icon}</span>
			<h3>{availableBlock.label}</h3>
			<button title="Vis/skjul redigering" onclick={() => (editorVisible = !editorVisible)} class="show-hide-editor">
				{#if editorVisible}
					<span class="material-icons-round">arrow_drop_up</span>
				{:else}
					<span class="material-icons-round">arrow_drop_down</span>
				{/if}
			</button>
		</label>
		<button title="Flyt op" onclick={moveBlockUp} class="up">
			<span class="material-icons-round">arrow_upward</span>
		</button>
		<button title="Flyt ned" onclick={moveBlockDown} class="down">
			<span class="material-icons-round">arrow_downward</span>
		</button>
		<button title="Duplikér" onclick={duplicateBlock}><span class="material-icons-round">content_copy</span></button>
		<button title="Slet" onclick={deleteBlock} class="delete"><span class="material-icons-round">delete</span></button>
	</div>
	{#if editorVisible}
		<div class="edit-area">
			<EditorComponent bind:block />
		</div>
	{/if}
</div>

<style lang="scss">
	.block-editor {
		max-width: 60rem;
		border: 1px solid var(--theme-light);
		border-left: 0.3rem solid var(--theme-light);
		border-radius: 0.3rem;
		box-shadow: 0.25rem 0.25rem 0.3rem #eeeeee;

		.top-bar {
			height: 3rem;
			padding: 0 0.5rem;
			display: flex;
			flex-flow: row nowrap;
			align-items: center;
			justify-content: end;
			gap: 0.5rem;
			border-radius: 0.3rem 0.3rem 0 0;
			//background-color: color-mix(color-mix(color-mix(var(--theme-light), white), white), white);

			h3 {
				font-family: 'Cabin', sans-serif;
				font-weight: bold;
				margin-bottom: 0;
			}

			.left {
				height: 2rem;
				display: flex;
				flex-flow: row nowrap;
				align-items: center;
				gap: 0.5rem;
				margin-right: auto;
				cursor: pointer;
			}

			.show-hide-editor span {
				transform: scale(150%);
			}

			button {
				background-color: transparent;
				border: none;
				color: black;

				display: flex;
				align-items: center;

				&:hover {
					color: var(--theme-light);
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

		.edit-area {
			border-top: 1px solid var(--theme-light);
			padding: 0.5rem;
		}
	}

	/* Hides the up and down buttons on first and last element. */
	.block-editor:last-child > .top-bar > .down {
		display: none;
	}

	.block-editor:last-child > .top-bar > .up {
		margin-right: 1.5rem;
	}

	/* For some reason first index is 2 */
	.block-editor:first-child > .top-bar > .up {
		display: none;
	}

	@media only screen and (max-width: 767px) {
		.block-editor .top-bar {
			.left {
				min-width: 0;
			}

			h3 {
				overflow: hidden;
				white-space: nowrap;
				text-overflow: ellipsis;
			}

			button {
				flex-shrink: 0;
			}

			button.down {
				margin-right: 0.5rem;
			}
		}
	}
</style>
