<script lang="ts">
	import type { PageServerData } from './$types';
	import type { Edition } from '#lib/types/editions.js';

	import { goto } from '$app/navigation';
	import CreateEditionPopup from '#lib/components/admin/large/CreateEditionPopup.svelte';
	import GeneralTopBar from '#lib/components/admin/large/GeneralTopBar.svelte';
	import List from '#lib/components/admin/large/List.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';

	import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';
	import { getEditionOptions } from '#lib/functions/editions.ts';
	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';

	let { data }: { data: PageServerData } = $props();

	// svelte-ignore state_referenced_locally
	let savedActiveId = $state(data.general.activeEditionId);

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		data.general,
		async (d) => {
			await saveData('/admin/api/general', d);
			savedActiveId = d.activeEditionId;
		}
	);
	let general = $derived(edit.data);

	const formatDate = (date: string) =>
		date ? new Date(date).toLocaleDateString('da-DK', { dateStyle: 'medium' }) : '';

	// The editions are saved right away and are not a part of the edit session.
	// svelte-ignore state_referenced_locally
	let editions: (Partial<Edition> & { id: string; name: string; dateText: string })[] = $state(
		data.editions.map((edition) => ({ ...edition, dateText: formatDate(edition.date) }))
	);
	let isCreating = $state(false);

	const openEdition = (id: string) => goto(`/admin/generelt/udgaver/${id}`);

	const addCreated = async (id: string, name: string) => {
		isCreating = false;
		editions.unshift({ id, name, dateText: '' });
		await openEdition(id);
	};

	const formatCount = (count: number, one: string, many: string) => `${count} ${count === 1 ? one : many}`;

	const confirmDeletion = ({ id, name }: { id?: string; name?: string }) => {
		if (id === savedActiveId || id === general.activeEditionId) {
			alert('Den aktive udgave kan ikke slettes. Vælg en anden aktiv udgave, og gem, før du sletter den.');
			return false;
		}
		const { courses, maps, points } = data.itemCounts[id!] ?? { courses: 0, maps: 0, points: 0 };
		const users = [
			courses && formatCount(courses, 'rute', 'ruter'),
			maps && formatCount(maps, 'kort', 'kort'),
			points && formatCount(points, 'punkt', 'punkter')
		].filter((text) => text !== 0);
		const usage = users.length
			? `\n\nUdgaven bruges af ${new Intl.ListFormat('da-DK').format(users)}. ` +
				'De bliver ikke slettet, men hører ikke længere til udgaven.'
			: '';
		return confirm(`Er du sikker på, du vil slette udgaven "${name}"?${usage}`);
	};

	const request = async (id: string, method: 'DELETE' | 'PATCH', body?: object) => {
		try {
			await assertResponseOk(
				await fetch(`/admin/api/editions/${id}`, {
					method,
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify(body)
				})
			);
		} catch (error) {
			alert(`Ændringen blev ikke gemt.\n${error instanceof Error ? error.message : String(error)}`);
			throw error; // The list then shows what it did before.
		}
	};
</script>

<GeneralTopBar {edit} />

<Subtitle>Udgaver</Subtitle>
<div class="spacing-05"></div>

<div class="active">
	<SelectField
		label="Aktiv udgave"
		bind:value={general.activeEditionId}
		options={[
			...(general.activeEditionId ? [] : [{ value: undefined, label: 'Vælg udgave' }]),
			...getEditionOptions(editions as Edition[])
		]}
	/>
</div>
<p class="explanation max">
	Hjemmesiden bruger løbsdato og tilmelding (Sportstiming) fra den aktive udgave, altså det netop overståede eller
	kommende løb. Nye ruter vises først, når den nye udgave aktiveres i ruteviseren på rute-siden under <a
		href="/admin/sider"
	>
		sider
	</a>.
</p>

<div class="spacing-1"></div>

<List
	bind:listItems={editions}
	headings={['Navn', 'Løbsdato', 'Sportstiming event ID']}
	displayKeys={['name', 'dateText', 'sportstiming']}
	editListItem={(i) => openEdition(editions[i].id)}
	openCreate={() => (isCreating = true)}
	setItemOrder={(id, order) => request(id, 'PATCH', { order })}
	deleteListItem={(id) => request(id, 'DELETE')}
	{confirmDeletion}
	canDuplicate={false}
/>

{#if isCreating}
	<CreateEditionPopup editions={editions as Edition[]} onCreated={addCreated} close={() => (isCreating = false)} />
{/if}

<div class="spacing-2"></div>

<Subtitle>Tilknytninger</Subtitle>
<div class="spacing-05"></div>

<div class="field-cluster">
	<TextField label="Facebook sidenavn" bind:value={general.integrations.facebook}></TextField>
	<TextField label="Instagram tag" bind:value={general.integrations.instagram}></TextField>
</div>

<style lang="scss">
	.active {
		width: fit-content;
		min-width: 10.75rem;
	}

	.field-cluster {
		display: flex;
		flex-flow: row wrap;
		gap: 0.5rem 2rem;
	}

	.explanation {
		color: var(--text-color);
		margin: 0.5rem 0 0 0; // top margin only
	}

	.max {
		max-width: 40rem;
	}

	.spacing-05 {
		height: 0.5rem;
	}

	.spacing-1 {
		height: 1rem;
	}

	.spacing-2 {
		height: 2rem;
	}

	@media only screen and (max-width: 767px) {
		.field-cluster {
			flex-flow: column nowrap;
			gap: 1rem;
		}
	}
</style>
