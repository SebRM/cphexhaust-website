<script lang="ts">
	import type { PageServerData } from './$types';

	import { getEditionOptions } from '#lib/functions/editions.ts';
	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';
	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import MultiSelectField from '#lib/components/admin/ui/MultiSelectField.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import NumberField from '#lib/components/admin/ui/NumberField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import MapFileEditor from '#lib/components/admin/large/MapFileEditor.svelte';
	import MapDrawingPopup from '#lib/components/admin/large/MapDrawingPopup.svelte';
	import BoundsField from '#lib/components/admin/ui/BoundsField.svelte';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		{ id: data.id, map: data.map },
		async (d) => {
			await saveData(`/admin/api/maps/${d.id}`, $state.snapshot(d.map));
		}
	);

	let map = $derived(edit.data.map);
	let showExplanation = $state(false);
</script>

<EditPageTopBar {...edit} title="Redigér kort" backLink="/admin/ruter/kort" id={edit.data.id} />

<div class="fields">
	<TextField label="Navn" bind:value={map.name} />
	<MultiSelectField
		label="Udgaver"
		options={getEditionOptions(data.editions)}
		bind:values={map.editionIds}
		emptyText="Vises ikke"
	/>
</div>

<div class="spacing-2"></div>

<Subtitle>Orienteringskort</Subtitle>

<p class="max">
	Vælg en fil fra OpenOrienteering Mapper (.omap) eller OCAD (.ocd), så bliver kortet tegnet her i browseren. Selve
	kortfilen uploades ikke, kun det tegnede kort.
	<button class="link" onclick={() => (showExplanation = true)}>Læs hvordan det virker</button>.
</p>

<MapFileEditor bind:map={edit.data.map} />

{#if !map.tileFile?.address}
	<div class="spacing-2"></div>

	<Subtitle>Kort fra en anden server</Subtitle>

	<div class="spacing-05"></div>

	<div class="fields">
		<TextField label="Adresse for tiles" bind:value={map.source.tiles[0]} double />
		<NumberField label="Tilestørrelse (px)" bind:value={map.source.tileSize} />
	</div>

	<div class="spacing-2"></div>

	<div class="fields">
		<NumberField label="Minimum zoom" bind:value={map.source.minzoom} />
		<NumberField label="Maximum zoom" bind:value={map.source.maxzoom} />
		<BoundsField label="Bounds" bind:bounds={map.source.bounds} />
	</div>
{/if}

{#if showExplanation}
	<MapDrawingPopup close={() => (showExplanation = false)} />
{/if}

<style lang="scss">
	.link {
		border: none;
		background: none;
		color: var(--link-color);
		text-align: left;
		cursor: pointer;

		&:hover {
			text-decoration: underline;
		}
	}

	.fields {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
	}

	.max {
		max-width: 40rem;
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
