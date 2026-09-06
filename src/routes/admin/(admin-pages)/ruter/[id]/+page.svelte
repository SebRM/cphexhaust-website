<script lang="ts">
	import type { PageServerData } from './$types';

	import { saveData } from '$lib/functions/saveData';
	import { createEditSession } from '$lib/functions/createEditSession.svelte';
	import Title from '$lib/components/admin/ui/Title.svelte';
	import EditPageTopBar from '$lib/components/admin/large/EditPageTopBar.svelte';
	import BackLink from '$lib/components/admin/ui/BackLink.svelte';
	import TextField from '$lib/components/admin/ui/TextField.svelte';
	import NumberField from '$lib/components/admin/ui/NumberField.svelte';
	import Subtitle from '$lib/components/admin/ui/Subtitle.svelte';
	import FileField from '$lib/components/admin/ui/FileField.svelte';
	import Button from '$lib/components/admin/ui/Button.svelte';
	import CheckboxField from '$lib/components/admin/ui/CheckboxField.svelte';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		data,
		async (d) => {
			await saveData(`/admin/api/courses/${d.id}`, $state.snapshot(d.course));
		}
	);

	let course = $derived(edit.data.course);

	let calculatedAtDateObject = $derived(new Date(course.calculatedAt ?? 0));
</script>

<EditPageTopBar {...edit}>
	<Title>Redigér rute</Title>
	<p class="sub">ID: &nbsp;{edit.data.id}</p>
	<BackLink href="/admin/ruter" />
</EditPageTopBar>

<div class="fields">
	<TextField label="Navn" bind:value={course.name} />
	<NumberField label="År" bind:value={course.year} />
	<CheckboxField label="Aktiv dette år?" bind:value={course.active} indepth="Indgår ruten i info mv.?" />
</div>

<div class="spacing-2"></div>

<Subtitle>Filer</Subtitle>

<div class="spacing-05"></div>

<div class="fields">
	<FileField label="GPX" path="uploads/courses/" accept=".gpx" bind:file={course.gpx} />
	<FileField label="KML" path="uploads/courses/" accept=".kml,.kmz" bind:file={course.kml} />
	<FileField label="PDF" path="uploads/courses/" accept=".pdf" bind:file={course.pdf} />
</div>

<div class="spacing-05"></div>

<p class="m2-below">
	Det er kun nødvendigt at uploade en GPX <i><u>eller</u></i> en KML fil, <br />
	da den anden genereres når du trykker på "Beregn" herunder.
</p>

<Subtitle>Beregnede værdier</Subtitle>

<div class="spacing-05"></div>

<Button buttonColor="var(--theme-contrast)" textColor="var(--theme-contrast)">
	<span class="material-icons-round">bar_chart</span> &nbsp; Beregn højdedata og generér graf
</Button>

<div class="spacing-05"></div>

<p>
	Når du trykker på knappen indlæses den uploadede kml-fil (eller alternativt gpx-fil), og hvis kun én af de to formater
	er til stede, genereres og uploades den anden.
</p>

<p>
	Herefter hentes data fra Danmarks Højdemodel fra Klimadatastyrelsens systemer, og et beregningsprogram regner den
	præcise stigning for ruten ud fra 25-cm-kurver.
</p>

<p>
	Samtidig laves et datasæt af punkter med den kommulative afstand fra start sammen med punktes højde over havet, som
	bruges til at vise grafen i ruteviseren.
</p>

{#if course.calculatedAt}
	{@const date = calculatedAtDateObject.toLocaleDateString('da-DK', { dateStyle: 'short' })}
	{@const time = calculatedAtDateObject.toLocaleTimeString('da-DK', { timeStyle: 'short' })}
	<p class="m2-below calc-status">Sidste beregning foretaget {date} kl. {time}.</p>
{:else}
	<p class="m2-below calc-status">Ingen beregning foretaget endnu.</p>
{/if}

{#if course.distance && course.elevation}
	<p>
		Distance:
		<u>{Math.round((course.distance ?? 0) * 100) / 100} m</u>. &nbsp;&nbsp;Stigning:
		<u>{Math.round((course.elevation ?? 0) * 100) / 100} m</u>.
	</p>
{/if}

<style lang="scss">
	p.m2-below {
		margin-bottom: 2rem;
	}

	.spacing-2 {
		height: 2rem;
	}

	.spacing-05 {
		height: 0.5rem;
	}

	.sub {
		margin-top: 0.5rem;
	}

	.fields {
		display: flex;
		flex-flow: row wrap;
		gap: 2rem;
	}
</style>
