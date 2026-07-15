<script lang="ts">
	import BackLink from '$lib/components/admin/ui/BackLink.svelte';
	import SaveButton from '$lib/components/admin/ui/SaveButton.svelte';
	import Subtitle from '$lib/components/admin/ui/Subtitle.svelte';
	import Title from '$lib/components/admin/ui/Title.svelte';
	import TextField from '$lib/components/admin/ui/TextField.svelte';
	import CheckboxField from '$lib/components/admin/ui/CheckboxField.svelte';
	import { onMount } from 'svelte';
	import type { PageServerData } from './$types';
	import { beforeNavigate } from '$app/navigation';
	import Button from '$lib/components/admin/ui/Button.svelte';
	import DropdownField from '$lib/components/admin/ui/DropdownField.svelte';

	// Prompt the user if they try to leave the page with unsaved changes on close or reload tab
	onMount(() => {
		const beforeUnload = (event: BeforeUnloadEvent) => {
			if (!changesMade) return;

			event.preventDefault();
			event.returnValue = ''; // Deprecated but still required for some browsers
		};

		window.addEventListener('beforeunload', beforeUnload);

		return () => {
			window.removeEventListener('beforeunload', beforeUnload);
		};
	});

	// Prompt the user if they try to leave the page with unsaved changes on navigation
	beforeNavigate((navigation) => {
		if (!changesMade) return;

		if (!confirm('OBS! Alle ugemte ændringer vil gå tabt!\nEr du sikker på, du vil forlade siden?')) {
			navigation.cancel();
		}
	});

	let { data }: { data: PageServerData } = $props();

	// Create a copy of the page data
	// svelte-ignore state_referenced_locally
	let original = $state(structuredClone(data));

	// Create another copy of the page data to be used for editing
	// svelte-ignore state_referenced_locally
	let page = $state(structuredClone(data));

	// Derive whether changes have been made by comparing the original and edited page data
	let changesMade = $derived(JSON.stringify(original) !== JSON.stringify(page));

	// Allow adding more content
	let selectedOption = $state('hero');

	const save = async () => {
		if (!changesMade) return;

		// Save the page data to the database
		try {
			await fetch(`/admin/api/sider/${page.id}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify(page)
			});
		} catch (error) {
			alert(`Der opstod en fejl under gemning af siden. \n ${error}`);
			return;
		}

		// Update the original page data to match the edited page data
		original = structuredClone($state.snapshot(page));
	};
</script>

<Title>Redigér side</Title>
<p>ID: &nbsp;{data.id}</p>

<SaveButton {changesMade} {save}></SaveButton>

<BackLink href={'/admin/sider'} />

<Subtitle>Oplysninger</Subtitle>

<div class="fields-container">
	<TextField label="Titel" bind:value={page.title} />

	<TextField label="URL" bind:value={page.slug} />

	<CheckboxField label="Navigation" indepth="Vis i menuen" bind:value={page.nav} />
</div>

<Subtitle>Indhold</Subtitle>

{#each page.content as block}
	<p>{block.component}</p>
{/each}

<div class="add-content-container">
	<span>Tiføj mere indhold: </span>
	<DropdownField
		options={[
			{
				value: 'hero',
				label: 'Hero'
			},
			{
				value: 'text',
				label: 'Text'
			},
			{
				value: 'image',
				label: 'Image'
			},
			{
				value: 'video',
				label: 'Video'
			}
		]}
		bind:value={selectedOption}
	/>
	<Button textColor="var(--theme-dark)" buttonColor="var(--theme-light)">
		<span class="material-icons-round">add</span> Tilføj
	</Button>
</div>

<style lang="scss">
	.fields-container {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
		margin-bottom: 2rem;
	}

	.add-content-container {
		display: flex;
		flex-flow: row nowrap;
		align-items: center;
		justify-content: end;
		gap: 0.5rem;
	}
</style>
