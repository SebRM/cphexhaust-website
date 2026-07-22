<script lang="ts">
	import Title from '$lib/components/admin/ui/Title.svelte';
	import Subtitle from '$lib/components/admin/ui/Subtitle.svelte';
	import TextField from '$lib/components/admin/ui/TextField.svelte';
	import RichTextField from '$lib/components/admin/ui/RichTextField.svelte';
	import type { LayoutData } from '../$types';

	interface Props {
		data: LayoutData;
	}

	let { data }: Props = $props();

	let temporary = $state('hi');
	let temporary2 = $state({ blocks: [] });
</script>

<Title>Generelt</Title>

<p class="sub">Generelle indstillinger for hjemmesiden.</p>

<Subtitle>Tilknytninger</Subtitle>
<div class="integration-ids">
	<TextField label="Facebook sidenavn" value="cphexhausttrail"></TextField>
	<TextField label="Instagram tag" value="copenhagenexhausttrail"></TextField>
	<TextField label="Sportstiming event ID" value="17273"></TextField>
</div>

<Subtitle>Variable (simple)</Subtitle>

<Subtitle>Variable (formaterede)</Subtitle>

<Subtitle>Footer</Subtitle>

<div class="headings">
	<TextField label="Overskrift 1" bind:value={temporary} />
	<TextField label="Overskrift 2" bind:value={temporary} />
	<TextField label="Overskrift 3" bind:value={temporary} />
</div>

<div class="rich-text-fields">
	<RichTextField label="Kolonne 1" bind:richText={temporary2} />
	<RichTextField label="Kolonne 2" bind:richText={temporary2} />
	<RichTextField label="Kolonne 3" bind:richText={temporary2} />

	<TextField label="Copyright" bind:value={temporary} />
</div>

<style lang="scss">
	p.sub {
		margin-bottom: 2rem;
	}

	.integration-ids {
		display: flex;
		flex-flow: row wrap;
		gap: 0.5rem 2rem;
		margin-bottom: 2rem;
	}

	.headings {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
		margin-bottom: 2rem;
	}

	.rich-text-fields {
		display: flex;
		flex-flow: column nowrap;
		gap: 2rem;
	}
</style>
