<script lang="ts">
	import type { TreKolonnerBlock } from '#lib/types/blocks.js';
	import RichTextField from '../ui/RichTextField.svelte';
	import SelectField from '../ui/SelectField.svelte';
	import TextField from '../ui/TextField.svelte';

	let { block = $bindable() }: { block: TreKolonnerBlock } = $props();
</script>

<SelectField
	label="Farve"
	bind:value={block.colour}
	options={[
		{ label: 'Mørkeblå', value: 'dark' },
		{ label: 'Lyseblå', value: 'light' },
		{ label: 'Orange', value: 'contrast' },
		{ label: 'Hvid', value: 'white' }
	]}
/>

<div class="headings">
	<TextField label="Overskrift 1" bind:value={block.overskrift1} />
	<TextField label="Overskrift 2" bind:value={block.overskrift2} />
	<TextField label="Overskrift 3" bind:value={block.overskrift3} />
</div>

<div class="rich-text-fields">
	<RichTextField label="Kolonne 1" bind:richText={block.column1} />
	<RichTextField label="Kolonne 2" bind:richText={block.column2} />
	<RichTextField label="Kolonne 3" bind:richText={block.column3} />

	<RichTextField label="Nederst" bind:richText={block.belowColumns} />
</div>

<style lang="scss">
	.headings {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
		margin: 2rem 0;
	}

	.rich-text-fields {
		display: flex;
		flex-flow: column nowrap;
		gap: 2rem;
	}

	@media only screen and (max-width: 767px) {
		.headings {
			flex-flow: column nowrap;
			gap: 1rem;
		}
	}
</style>
