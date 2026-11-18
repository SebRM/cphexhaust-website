<script lang="ts">
	import type { TekstBlock } from '#lib/types/blocks.js';
	import RichTextField from '../ui/RichTextField.svelte';

	let { block = $bindable() }: { block: TekstBlock } = $props();
</script>

<RichTextField bind:richText={block.richText} />
