<script lang="ts">
	import type { PageServerData } from './$types';

	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';
	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import BoundsField from '#lib/components/admin/ui/BoundsField.svelte';
	import DateField from '#lib/components/admin/ui/DateField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import TimeField from '#lib/components/admin/ui/TimeField.svelte';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		data,
		async (d) => await saveData(`/admin/api/editions/${d.id}`, d.edition)
	);

	let edition = $derived(edit.data.edition);
</script>

<EditPageTopBar {...edit} title="Redigér udgave" backLink="/admin/generelt" id={edit.data.id} />

<div class="fields">
	<TextField label="Navn" bind:value={edition.name} />
	<DateField label="Løbsdato" bind:value={edition.date} />
	<TimeField label="Stævnestart" bind:value={edition.startTime} />
	<TextField label="Sportstiming event ID" bind:value={edition.sportstiming} />
</div>
<p>
	Løbsdato og event ID bruges på hjemmesiden, når udgaven er den aktive. Linket til Sportstiming er skjult, så længe
	event ID er tomt.
</p>

<div class="spacing-2"></div>

<Subtitle>Ruteviser</Subtitle>

<div class="spacing-05"></div>

<BoundsField
	label="Område"
	bind:bounds={() => edition.bounds ?? undefined, (bounds) => (edition.bounds = bounds ?? null)}
/>
<p>
	Området, som kortet viser. Vælges der ikke noget, tilpasses det ruterne. Ruter, kort og punkter vælges til på deres
	egne sider under <a href="/admin/ruter">Ruter</a>.
</p>

<style lang="scss">
	p {
		max-width: 40rem;
		margin: 1rem 0 0;
	}

	.fields {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
	}

	.spacing-05 {
		height: 0.5rem;
	}

	.spacing-2 {
		height: 2rem;
	}

	@media only screen and (max-width: 767px) {
		.fields {
			flex-flow: column nowrap;
			gap: 1rem;
		}
	}
</style>
