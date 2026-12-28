<script lang="ts">
	import type { PageServerData } from './$types';

	import GeneralTopBar from '#lib/components/admin/large/GeneralTopBar.svelte';
	import RichTextField from '#lib/components/admin/ui/RichTextField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';

	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		{ footer: data.footer },
		async (d) => await saveData('/admin/api/general', d)
	);

	let footer = $derived(edit.data.footer);
</script>

<GeneralTopBar {edit} />

<Subtitle>Footer</Subtitle>

<div class="headings">
	<TextField label="Overskrift 1" bind:value={footer.overskrift1} />
	<TextField label="Overskrift 2" bind:value={footer.overskrift2} />
	<TextField label="Overskrift 3" bind:value={footer.overskrift3} />
</div>

<div class="rich-text-fields">
	<RichTextField label="Kolonne 1" bind:richText={footer.column1} />
	<RichTextField label="Kolonne 2" bind:richText={footer.column2} />
	<RichTextField label="Kolonne 3" bind:richText={footer.column3} />

	<TextField label="Copyright" bind:value={footer.copyright} />
</div>

<style lang="scss">
	.headings {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
		margin-bottom: 2rem;
		margin-top: 0.5rem;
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
