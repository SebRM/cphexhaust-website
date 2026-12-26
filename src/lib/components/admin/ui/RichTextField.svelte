<script lang="ts">
	import type { RichText } from '#lib/types/richText.js';
	import { onDestroy, onMount } from 'svelte';

	interface Props {
		label?: string;
		richText: RichText;
	}

	let { label, richText = $bindable() }: Props = $props();

	// Element to hold the editorjs editor.
	let holder: HTMLDivElement;

	let destroyed = false;
	onDestroy(() => (destroyed = true));

	onMount(async () => {
		// Dynamic imports to avoid using browser only apis on the server upon import.
		const [
			{ default: EditorJS },
			{ default: Header },
			{ default: List },
			{ default: Delimiter },
			{ default: CustomTable }
		] = await Promise.all([
			import('@editorjs/editorjs'),
			import('@editorjs/header'),
			import('@editorjs/list'),
			import('@editorjs/delimiter'),
			import('#lib/components/admin/editorjs-plugins/customEditorjsTable.svelte.ts')
		]);

		// Editor config
		const editor = new EditorJS({
			holder,
			data: $state.snapshot(richText),
			inlineToolbar: true,
			tunes: [],

			onChange: async () => {
				const newRichText = (await editor.save()) as RichText;
				// Changes are reported with a delay, so the field can be gone, and the binding could point to another block.
				if (!destroyed) richText = newRichText;
			},

			tools: {
				header: {
					class: Header,
					inlineToolbar: true,
					config: {
						levels: [2, 3, 4],
						defaultLevel: 2
					}
				},
				list: {
					class: List,
					inlineToolbar: ['link', 'bold', 'italic'],
					config: {
						defaultStyle: 'unordered'
					}
				},
				delimiter: Delimiter,
				table: {
					class: CustomTable,
					inlineToolbar: true
				}
			}
		});
	});
</script>

<div class="label">
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<div lang="da" class="editorjs" bind:this={holder}></div>
</div>

<style lang="scss">
	.label {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;

		.editorjs {
			border: 1px solid var(--theme-light);
			border-radius: 0.3rem;
			background-color: white;

			&:active,
			&:focus {
				border-color: var(--theme-dark);
				outline: 1px solid var(--theme-dark);
			}
		}
	}

	// Modifications of the editorjs editor itself:

	:global(.ce-toolbar) {
		left: auto;
		right: 0;
	}

	:global(.ce-toolbar__actions) {
		right: 0;
	}

	:global(.ce-block__content) {
		margin-left: 0.5rem;
		margin-right: 4rem;
		max-width: none;
	}

	:global(.codex-editor__redactor) {
		padding-bottom: 2rem !important;
	}

	:global(h2.ce-header) {
		font-size: 2rem;
		color: var(--heading-color);
		padding: 0.4rem 0;
	}

	:global(h3.ce-header) {
		font-size: 1.5rem;
		color: var(--heading-color);
		padding: 0.4rem 0;
	}

	:global(h4.ce-header) {
		font-size: 1.2rem;
		color: var(--heading-color);
		padding: 0.4rem 0;
	}

	:global(div.ce-paragraph),
	:global(div.cdx-list__item-content) {
		color: var(--text-color);
	}
</style>
