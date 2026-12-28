<script lang="ts">
	import type { PageServerData } from './$types';

	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';
	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import NumberField from '#lib/components/admin/ui/NumberField.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		data,
		async (d) => {
			await saveData(`/admin/api/points/${d.id}`, $state.snapshot(d.point));
		}
	);

	let point = $derived(edit.data.point);
</script>

<EditPageTopBar {...edit} title="Redigér punkt" backLink="/admin/ruter/punkter" id={edit.data.id} />

<div class="fields">
	<TextField label="Navn" bind:value={point.properties.name} />
	<TextField label="Navn som vises" bind:value={point.properties.displayName} placeholder={point.properties.name} />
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

<div class="fields">
	<NumberField label="Breddegrad" bind:value={point.geometry.coordinates[1]} />
	<NumberField label="Længdegrad" bind:value={point.geometry.coordinates[0]} />
</div>

<style lang="scss">
	.fields {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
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
