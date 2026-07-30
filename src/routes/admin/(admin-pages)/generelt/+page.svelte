<script lang="ts">
	import type { PageServerData } from './$types';

	import Title from '$lib/components/admin/ui/Title.svelte';
	import Subtitle from '$lib/components/admin/ui/Subtitle.svelte';
	import TextField from '$lib/components/admin/ui/TextField.svelte';
	import DateField from '$lib/components/admin/ui/DateField.svelte';
	import TimeField from '$lib/components/admin/ui/TimeField.svelte';
	import RichTextField from '$lib/components/admin/ui/RichTextField.svelte';

	import EditPageTopBar from '$lib/components/admin/large/EditPageTopBar.svelte';
	import List from '$lib/components/admin/large/List.svelte';
	import CheckboxField from '$lib/components/admin/ui/CheckboxField.svelte';
	import Popup from '$lib/components/admin/ui/Popup.svelte';
	import FileField from '$lib/components/admin/ui/FileField.svelte';

	import { saveData } from '$lib/functions/saveData';
	import { commitFileActions } from '$lib/functions/fileUpload';

	interface Props {
		data: PageServerData;
	}

	let { data }: Props = $props();

	// Create a copy of the general data
	// svelte-ignore state_referenced_locally
	let original = $state(structuredClone(data));

	// Create another copy of the general data to be used for editing
	// svelte-ignore state_referenced_locally
	let general = $state(structuredClone(data));

	// Derive whether changes have been made by comparing the original and edited general data
	let changesMade = $derived(JSON.stringify(original) !== JSON.stringify(general));

	// Decide if a popup should be shown for a sponsor at given index
	let editingSponsor: number | null = $state(null);

	// Action for the save button
	const save = async () => {
		if (!changesMade) return;

		// Upload/delete any pending files to/from cloud storage
		await commitFileActions();

		// Save the general data to the database
		await saveData('/admin/api/general', $state.snapshot(general));

		// Update the original page data to match the edited page data
		original = structuredClone($state.snapshot(general));

		// Close editing of sponsor if open (shouldn't be possible but better safe than sorry)
		editingSponsor = null;
	};
</script>

<EditPageTopBar {changesMade} {save}>
	<Title>Generelt</Title>
</EditPageTopBar>

<div class="field-cluster">
	<DateField label="Løbsdato" bind:value={general.date} />
	<TimeField label="Stævnestart" value="10:00" />
</div>
<p class="sub">Grunddata for det aktive (netop overståede eller kommende) løb</p>

<Subtitle>Tilknytninger</Subtitle>
<div class="spacing-05"></div>

<div class="field-cluster">
	<div>
		<TextField label="Facebook sidenavn" bind:value={general.integrations.facebook}></TextField>
		<p class="explanation">Bør ikke ændres</p>
	</div>
	<div>
		<TextField label="Instagram tag" bind:value={general.integrations.instagram}></TextField>
		<p class="explanation">Bør ikke ændres</p>
	</div>
	<div>
		<TextField label="Sportstiming event ID" bind:value={general.integrations.sportstiming}></TextField>
		<p class="explanation">Skal opdateres hvert år</p>
	</div>
</div>

<div class="spacing-2"></div>

<!--<Subtitle>Variable (simple)</Subtitle>

<Subtitle>Variable (formaterede)</Subtitle>-->

<Subtitle>Sponsorer</Subtitle>

<div class="spacing-05"></div>

<List
	bind:listItems={general.sponsors}
	headings={['Sponsor', 'Link', 'Logo', ' Aktiv']}
	displayKeys={['name', 'link', 'logo', 'active']}
	editListItem={async (i: number) => {
		editingSponsor = i;
	}}
/>

{#if editingSponsor !== null}
	<Popup
		close={() => {
			editingSponsor = null;
		}}
	>
		<Subtitle>Redigér sponsor</Subtitle>
		<div class="field-cluster sponsor">
			<TextField label="Navn" bind:value={general.sponsors[editingSponsor].name} />
			<TextField label="Link" bind:value={general.sponsors[editingSponsor].link} />
			<FileField
				label="Logo"
				bind:file={general.sponsors[editingSponsor].logo}
				path="uploads/sponsor-logos/"
				accept="image/*"
			/>
			<CheckboxField
				label="Aktiv?"
				indepth="Vis sponsor på siden?"
				bind:value={general.sponsors[editingSponsor].active}
			/>
		</div>
	</Popup>
{/if}

<div class="spacing-2"></div>

<Subtitle>Footer</Subtitle>

<div class="headings">
	<TextField label="Overskrift 1" bind:value={general.footer.overskrift1} />
	<TextField label="Overskrift 2" bind:value={general.footer.overskrift2} />
	<TextField label="Overskrift 3" bind:value={general.footer.overskrift3} />
</div>

<div class="rich-text-fields">
	<RichTextField label="Kolonne 1" bind:richText={general.footer.column1} />
	<RichTextField label="Kolonne 2" bind:richText={general.footer.column2} />
	<RichTextField label="Kolonne 3" bind:richText={general.footer.column3} />

	<TextField label="Copyright" bind:value={general.footer.copyright} />
</div>

<style lang="scss">
	p.sub {
		margin-top: 0.5rem;
		margin-bottom: 2rem;
	}

	.field-cluster {
		display: flex;
		flex-flow: row wrap;
		gap: 0.5rem 2rem;

		&.sponsor {
			margin-top: 1.5rem; //Total 2rem
		}
	}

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

	.explanation {
		color: var(--text-color);
		margin: 0.5rem 0 0 0; // top margin only
	}

	.spacing-05 {
		height: 0.5rem;
	}

	.spacing-2 {
		height: 2rem;
	}
</style>
