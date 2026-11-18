<script lang="ts">
	import type { BannerBlock } from '#lib/types/blocks.js';
	import RichTextField from '../ui/RichTextField.svelte';
	import TextField from '../ui/TextField.svelte';

	let { block = $bindable() }: { block: BannerBlock } = $props();
</script>

<TextField label="Overskrift" bind:value={block.overskrift} />

<div class="spacing"></div>

<RichTextField label="Tekst" bind:richText={block.richText} />

<style lang="scss">
	.spacing {
		height: 2rem;
	}
</style>
