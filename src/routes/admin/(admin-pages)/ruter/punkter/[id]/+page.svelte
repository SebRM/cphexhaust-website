<script lang="ts">
	import type { PageServerData } from './$types';

	import { getEditionOptions } from '#lib/functions/editions.ts';
	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';
	import { pointIcons } from '#lib/objects/pointIcons.ts';
	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import MultiSelectField from '#lib/components/admin/ui/MultiSelectField.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import PointField from '#lib/components/admin/ui/PointField.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		{ id: data.id, point: data.point },
		async (d) => {
			await saveData(`/admin/api/points/${d.id}`, $state.snapshot(d.point));
		}
	);

	let point = $derived(edit.data.point);
</script>

<EditPageTopBar {...edit} title="Redigér punkt" backLink="/admin/ruter/punkter" id={edit.data.id} />

<div class="fields">
	<TextField label="Navn" bind:value={point.properties.name} />
	<MultiSelectField
		label="Udgaver"
		options={getEditionOptions(data.editions)}
		bind:values={point.editionIds}
		emptyText="Vises ikke"
	/>
	<SelectField
		label="Kategori"
		bind:value={point.properties.type}
		options={[
			{ value: 'Parkering', label: 'Parkering' },
			{ value: 'Stævneplads', label: 'Stævneplads' },
			{ value: 'Bakkespurt', label: 'Bakkespurt' },
			{ value: 'Væskepost', label: 'Væskepost' }
		]}
	/>
</div>

<div class="spacing-2"></div>

<PointField label="Placering" bind:coordinates={point.geometry.coordinates} icon={pointIcons[point.properties.type]} />

<style lang="scss">
	.spacing-2 {
		height: 2rem;
	}

	.fields {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
	}

	@media only screen and (max-width: 767px) {
		.fields {
			flex-flow: column nowrap;
			gap: 1rem;
		}

		.spacing-2 {
			height: 1rem;
		}
	}
</style>
