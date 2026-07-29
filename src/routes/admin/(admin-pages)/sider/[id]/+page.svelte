<script lang="ts">
	import BackLink from '$lib/components/admin/ui/BackLink.svelte';
	import Title from '$lib/components/admin/ui/Title.svelte';
	import Subtitle from '$lib/components/admin/ui/Subtitle.svelte';
	import Button from '$lib/components/admin/ui/Button.svelte';
	import BlockEditor from '$lib/components/admin/block-editors/BlockEditor.svelte';
	import TextField from '$lib/components/admin/ui/TextField.svelte';
	import CheckboxField from '$lib/components/admin/ui/CheckboxField.svelte';
	import SelectField from '$lib/components/admin/ui/SelectField.svelte';
	import { onMount } from 'svelte';
	import type { PageServerData } from './$types';
	import { beforeNavigate } from '$app/navigation';
	import { availableContentBlocks } from '$lib/functions/availableContentBlocks';
	import EditPageTopBar from '$lib/components/admin/large/EditPageTopBar.svelte';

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
	let original = $state(structuredClone(data.page));

	// Create another copy of the page data to be used for editing
	// svelte-ignore state_referenced_locally
	let page = $state(structuredClone(data.page));

	// Derive whether changes have been made by comparing the original and edited page data
	let changesMade = $derived(JSON.stringify(original) !== JSON.stringify(page));

	// Sets default selected block to add as the first available content block.
	let selectedBlockToAdd = $state(Object.keys(availableContentBlocks)[0]);

	// Action for the save button
	const save = async () => {
		if (!changesMade) return;

		// Save the page data to the database
		try {
			await fetch(`/admin/api/sider/${data.id}`, {
				method: 'PUT',
				headers: {
					'Content-Type': 'application/json'
				},
				body: JSON.stringify($state.snapshot(page))
			});
		} catch (error) {
			alert(`Der opstod en fejl under gemning af siden. \n ${error}`);
			return;
		}

		// Update the original page data to match the edited page data
		original = structuredClone($state.snapshot(page));
	};
</script>

<EditPageTopBar {changesMade} {save}>
	<Title>Redigér side</Title>
	<p class="sub">ID: &nbsp;{data.id}</p>
	<BackLink href="/admin/sider" />
</EditPageTopBar>

<div class="fields-container">
	<TextField label="Titel" bind:value={page.title} />

	<TextField label="URL" bind:value={page.slug} />

	<CheckboxField label="Navigation" indepth="Vis i header-menuen" bind:value={page.nav} />
</div>

<Subtitle>Indhold</Subtitle>
<div class="edit-content-container">
	{#each page.content as block, i}
		<BlockEditor
			bind:block={page.content[i]}
			moveBlockUp={() => {
				if (i === 0) return; // Cannot move up first block
				page.content.splice(i - 1, 0, $state.snapshot(page.content[i])); // Adds block, one index above
				page.content.splice(i + 1, 1); // Removes old block
			}}
			moveBlockDown={() => {
				if (i === page.content.length - 1) return; // Cannot move down last block
				page.content.splice(i + 2, 0, $state.snapshot(page.content[i])); // Adds block, two indecies below
				page.content.splice(i, 1); // Removes old block
			}}
			duplicateBlock={() => page.content.splice(i, 0, $state.snapshot(page.content[i]))}
			// Adds copy at same index
			deleteBlock={() => page.content.splice(i, 1)} // Removes block at index.
		/>
	{/each}
</div>

<div class="add-content-container">
	<span>Tiføj mere indhold: </span>
	<SelectField
		options={Object.entries(availableContentBlocks).map(([key, entry]) => ({
			value: key,
			label: entry.label
		}))}
		bind:value={selectedBlockToAdd}
	/>
	<Button
		textColor="var(--theme-dark)"
		buttonColor="var(--theme-light)"
		onclick={() => page.content.push({ type: selectedBlockToAdd })}
	>
		<span class="material-icons-round">add</span> Tilføj
	</Button>
</div>

<style lang="scss">
	.sub {
		margin-top: 0.5rem;
	}
	.fields-container {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
		margin-bottom: 2rem;
	}

	.edit-content-container {
		display: flex;
		flex-flow: column nowrap;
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
