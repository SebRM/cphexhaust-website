<script lang="ts">
	import type { OverskriftBlock } from '#lib/types/blocks.js';
	import TextField from '../ui/TextField.svelte';

	let { block = $bindable() }: { block: OverskriftBlock } = $props();
</script>

<p>
	En stor overskrift (h1) øverst på siden. Der bør højst være én overskrift pr. side, og den bør komme som det første.
</p>
<TextField bind:value={block.overskrift} />

<style>
	p {
		margin-bottom: 0.5rem;
	}
</style>
