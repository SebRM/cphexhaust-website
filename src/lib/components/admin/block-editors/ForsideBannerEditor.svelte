<script lang="ts">
	import type { ForsideBannerBlock } from '#lib/types/blocks.js';
	import CheckboxField from '../ui/CheckboxField.svelte';
	import TextField from '../ui/TextField.svelte';

	let { block = $bindable() }: { block: ForsideBannerBlock } = $props();
</script>

<div class="text-fields">
	<TextField label="Overskrift" bind:value={block.overskrift} />
	<TextField label="Underoverskrift" bind:value={block.underoverskrift} />
</div>

<div class="use-button-fields">
	<CheckboxField label="Brug knap?" bind:value={block.button} indepth="En knap vises på forsiden med link" />
	<TextField label="Knap Link" bind:value={block.buttonLink} />
</div>

<style lang="scss">
	.text-fields {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
		margin-bottom: 2rem;
	}

	.use-button-fields {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
	}

	@media only screen and (max-width: 767px) {
		.text-fields,
		.use-button-fields {
			flex-flow: column nowrap;
			gap: 1rem;
		}
	}
</style>
