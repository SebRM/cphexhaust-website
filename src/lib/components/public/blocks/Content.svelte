<script lang="ts">
	import type { ContentBlock } from '#lib/types/blocks.js';
	import { availableContentBlocks } from '#lib/objects/availableContentBlocks.ts';
	import type { Component } from 'svelte';

	let { block }: { block: ContentBlock } = $props();

	let availableBlock = $derived(availableContentBlocks[block.type]);
	let RenderComponent = $derived(availableBlock.renderComponent as Component<{ block: ContentBlock }>);
</script>

<RenderComponent {block} />
