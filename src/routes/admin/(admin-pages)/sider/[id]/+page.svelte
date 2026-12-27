<script lang="ts">
	import type { PageServerData } from './$types';

	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import BackLink from '#lib/components/admin/ui/BackLink.svelte';
	import Title from '#lib/components/admin/ui/Title.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import BlockEditor from '#lib/components/admin/block-editors/BlockEditor.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import TextareaField from '#lib/components/admin/ui/TextareaField.svelte';
	import CheckboxField from '#lib/components/admin/ui/CheckboxField.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';

	import { availableContentBlocks } from '#lib/objects/availableContentBlocks.ts';
	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		data,
		async (d) => {
			await saveData(`/admin/api/pages/${d.id}`, $state.snapshot(d.page));
		}
	);

	let page = $derived(edit.data.page);

	// Sets default selected block to add as the first available content block.
	let selectedBlockToAdd = $state(Object.keys(availableContentBlocks)[0]);
</script>

<EditPageTopBar changesMade={edit.changesMade} save={edit.save}>
	<Title>Redigér side</Title>
	<p class="sub">ID: &nbsp;{edit.data.id}</p>
	<BackLink href="/admin/sider" />
</EditPageTopBar>

<div class="fields-container">
	<TextField label="Titel" bind:value={page.title} />

	<TextField label="URL" bind:value={page.slug} />

	<CheckboxField label="Navigation" indepth="Vis i header-menuen" bind:value={page.nav} />

	<TextareaField
		label="Beskrivelse"
		placeholder="Vises i søgeresultater og ved deling. Gerne 1-2 sætninger."
		bind:value={page.description}
	/>
</div>

<Subtitle>Indhold</Subtitle>
<div class="edit-content-container">
	<!-- Keyed by block, so each editor follows its own block when others are moved or deleted. -->
	{#each page.content as block, i (block)}
		<BlockEditor
			bind:block={page.content[i]}
			moveBlockUp={() => {
				if (i === 0) return; // Cannot move up first block
				page.content.splice(i - 1, 0, ...page.content.splice(i, 1));
			}}
			moveBlockDown={() => {
				if (i === page.content.length - 1) return; // Cannot move down last block
				page.content.splice(i + 1, 0, ...page.content.splice(i, 1));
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
