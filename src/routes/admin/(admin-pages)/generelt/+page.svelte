<script lang="ts">
	import type { PageServerData } from './$types';

	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import DateField from '#lib/components/admin/ui/DateField.svelte';
	import TimeField from '#lib/components/admin/ui/TimeField.svelte';
	import RichTextField from '#lib/components/admin/ui/RichTextField.svelte';

	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import List from '#lib/components/admin/large/List.svelte';
	import CheckboxField from '#lib/components/admin/ui/CheckboxField.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import FileField from '#lib/components/admin/ui/FileField.svelte';

	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';
	import Sponsors from '#lib/components/public/large/Sponsors.svelte';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		data,
		async (d) => {
			// Save the general data to the database
			await saveData('/admin/api/general', d);
			// Close editing of sponsor if open (shouldn't be possible but better safe than sorry)
			editingSponsor = null;
		}
	);

	// Decide if a popup should be shown for a sponsor at given index
	let editingSponsor: number | null = $state(null);

	let general = $derived(edit.data);
</script>

<EditPageTopBar changesMade={edit.changesMade} save={edit.save} title="Generelt" />

<div class="field-cluster">
	<DateField label="Løbsdato" bind:value={general.date} />
	<TimeField label="Stævnestart" bind:value={general.startTime} />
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

	@media only screen and (max-width: 767px) {
		.field-cluster,
		.headings {
			flex-flow: column nowrap;
			gap: 1rem;
		}
	}
</style>
