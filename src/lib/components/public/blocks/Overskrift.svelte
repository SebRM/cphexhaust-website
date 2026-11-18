<script lang="ts">
	import type { OverskriftBlock } from '#lib/types/blocks.js';

	let { block }: { block: OverskriftBlock } = $props();
</script>

<h1>{block.overskrift ?? ''}</h1>

<style>
	h1 {
		font-size: 2.75rem;
		max-width: var(--page-max-width);
		padding: 0 1rem;
		margin-right: auto;
		margin-left: auto;
	}
</style>
