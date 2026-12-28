<script lang="ts">
	import type { PageServerData } from './$types';

	import GeneralTopBar from '#lib/components/admin/large/GeneralTopBar.svelte';
	import List from '#lib/components/admin/large/List.svelte';
	import CheckboxField from '#lib/components/admin/ui/CheckboxField.svelte';
	import FileField from '#lib/components/admin/ui/FileField.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';

	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		{ sponsors: data.sponsors },
		async (d) => {
			await saveData('/admin/api/general', d);
			// Close editing of sponsor if open (shouldn't be possible but better safe than sorry)
			editingSponsor = null;
		}
	);

	// Decide if a popup should be shown for a sponsor at given index
	let editingSponsor: number | null = $state(null);

	let sponsors = $derived(edit.data.sponsors);
</script>

<GeneralTopBar {edit} />

<Subtitle>Sponsorer</Subtitle>

<div class="spacing-05"></div>

<List
	bind:listItems={edit.data.sponsors}
	headings={['Sponsor', 'Link', 'Logo', ' Aktiv']}
	displayKeys={['name', 'link', 'logo.filename', 'active']}
	editListItem={async (i: number) => {
		editingSponsor = i;
	}}
	prepareDuplicate={(sponsor) => ({ ...sponsor, logo: undefined })}
/>

{#if editingSponsor !== null}
	<Popup
		close={() => {
			editingSponsor = null;
		}}
	>
		<Subtitle>Redigér sponsor</Subtitle>
		<div class="sponsor">
			<TextField label="Navn" bind:value={sponsors[editingSponsor].name} />
			<TextField label="Link" bind:value={sponsors[editingSponsor].link} />
			<FileField
				label="Logo"
				bind:file={sponsors[editingSponsor].logo}
				path="uploads/sponsor-logos/"
				accept="image/*"
			/>
			<CheckboxField label="Aktiv?" indepth="Vis sponsor på siden?" bind:value={sponsors[editingSponsor].active} />
		</div>
	</Popup>
{/if}

<style lang="scss">
	.sponsor {
		display: flex;
		flex-flow: row wrap;
		gap: 0.5rem 2rem;
		margin-top: 1.5rem; //Total 2rem
	}

	.spacing-05 {
		height: 0.5rem;
	}

	@media only screen and (max-width: 767px) {
		.sponsor {
			flex-flow: column nowrap;
			gap: 1rem;
		}
	}
</style>
