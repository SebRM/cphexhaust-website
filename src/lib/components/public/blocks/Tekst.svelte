<script lang="ts">
	import type { TekstBlock } from '#lib/types/blocks.js';
	import RichText from '#lib/components/public/large/RichText.svelte';

	let { block }: { block: TekstBlock } = $props();
</script>

<div class="text-container">
	<RichText richText={block.richText} />
</div>

<style lang="scss">
	.text-container {
		max-width: var(--page-max-width);
		padding: 0 1rem;
		margin-right: auto;
		margin-left: auto;
	}
</style>
