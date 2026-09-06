<script lang="ts">
	import type { ContentBlock } from '$lib/types/blocks';
	import { availableContentBlocks } from '$lib/objects/availableContentBlocks';
	import type { Component } from 'svelte';

	let { block }: { block: ContentBlock } = $props();

	let availableBlock = $derived(availableContentBlocks[block.type]);
	let RenderComponent = $derived(availableBlock.renderComponent as Component<{ block: ContentBlock }>);
</script>

<RenderComponent {block} />
