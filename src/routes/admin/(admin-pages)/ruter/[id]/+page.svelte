<script lang="ts">
	import type { PageServerData } from './$types';

	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';
	import Title from '#lib/components/admin/ui/Title.svelte';
	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import BackLink from '#lib/components/admin/ui/BackLink.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import NumberField from '#lib/components/admin/ui/NumberField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import FileField from '#lib/components/admin/ui/FileField.svelte';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import CheckboxField from '#lib/components/admin/ui/CheckboxField.svelte';
	import CourseCalculationPopup from '#lib/components/admin/large/CourseCalculationPopup.svelte';
	import courseCalculator from '#lib/functions/courses/courseCalculator.ts';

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
	let isCalculating = $state(false);
	let calculationLogs = $state<string[]>([]);
	let showExplanation = $state(false);

	const formatMetres = (metres: number | undefined) =>
		metres === undefined ? 'Ukendt' : `${Math.round(metres * 100) / 100} m`;

	const calculate = async () => {
		isCalculating = true;
		calculationLogs = [];

		const log = (message: string) => {
			calculationLogs.push(message);
		};

		try {
			if (edit.changesMade) {
				log('Uploader eventuelle filer og gemmer ændringer...');
				await edit.save();
				log('Gemt. Starter beregning...');
			} else {
				log('Starter beregning...');
			}

			edit.data.course = await courseCalculator(course, log);

			log('Beregning færdig. Gemmer ændringer...');
			await edit.save();
			log('Ændringer gemt.');
		} catch (error) {
			log(`Der opstod en fejl: ${error instanceof Error ? error.message : String(error)}`);
			console.error(error);
		} finally {
			isCalculating = false;
		}
	};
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

<div class="spacing-05"></div>

<p class="max m0">
	Navn er det, som vises i rutevisere på den offentlige side. År er blot til at holde dem adskilt internt. Hvis du
	klikker af i "Aktiv dette år" indgår denne rute i de variable, som bruges på forsiden og infosiden (feature findes
	ikke endnu)
</p>

<div class="spacing-2"></div>

<Subtitle>Filer</Subtitle>

<div class="spacing-05"></div>

<div class="fields">
	<FileField label="GPX" path="uploads/courses/" accept=".gpx" bind:file={course.gpx} />
	<FileField label="KML" path="uploads/courses/" accept=".kml" bind:file={course.kml} />
	<FileField label="PDF" path="uploads/courses/" accept=".pdf" bind:file={course.pdf} />
</div>

<div class="spacing-05"></div>

<p class="max m2-below">
	Det er kun nødvendigt at uploade en GPX <i><u>eller</u></i> en KML fil, <br />
	da den anden genereres når du trykker på "Beregn" herunder.
</p>

<Subtitle>Beregnede værdier</Subtitle>

<div class="spacing-05"></div>

<Button
	buttonColor={!isCalculating ? 'var(--theme-contrast)' : 'gray'}
	textColor={!isCalculating ? 'var(--theme-contrast)' : 'gray'}
	onclick={calculate}
	disabled={isCalculating}
>
	{#if isCalculating}
		<span class="material-icons-round loading">loop</span>
	{:else}
		<span class="material-icons-round">bar_chart</span>
	{/if}

	&nbsp; Beregn højdedata og generér graf
</Button>

<div class="spacing-05"></div>

<p class="max">
	Når du trykker på knappen indlæses den uploadede kml-fil (eller alternativt gpx-fil), og hvis kun én af de to formater
	er til stede, genereres og uploades den anden.
</p>

<p class="max">
	Herefter beregnes rutens stigning ud fra Danmarks Højdemodel.
	<button class="link" onclick={() => (showExplanation = true)}>Læs mere om, hvordan beregningen foregår</button>.
</p>

<p class="m2-below max">
	Samtidig laves et datasæt af punkter med den kommulative afstand fra start sammen med punktes højde over havet, som
	bruges til at vise grafen i ruteviseren.
</p>

{#if calculationLogs.length > 0}
	<code class="max">
		{#each calculationLogs as log}
			> {log} <br />
		{/each}
	</code>

	<div class="spacing-05"></div>

	<Button buttonColor="var(--theme-contrast)" textColor="var(--theme-contrast)" onclick={() => (calculationLogs = [])}>
		Ryd loggen
	</Button>

	<div class="spacing-2"></div>
{/if}

{#if course.calculatedAt}
	{const date = $derived(calculatedAtDateObject.toLocaleDateString('da-DK', { dateStyle: 'short' }))}
	{const time = $derived(calculatedAtDateObject.toLocaleTimeString('da-DK', { timeStyle: 'short' }))}
	<dl>
		<dt>Sidste beregning</dt>
		<dd>{date} kl. {time}</dd>
		<dt>Distance</dt>
		<dd>{formatMetres(course.distance)}</dd>
		<dt>Stigning</dt>
		<dd>{formatMetres(course.elevation)}</dd>
	</dl>
{:else}
	<p>Ingen beregning foretaget endnu.</p>
{/if}

{#if showExplanation}
	<CourseCalculationPopup close={() => (showExplanation = false)} />
{/if}

<style lang="scss">
	.link {
		border: none;
		background: none;
		color: var(--link-color);
		text-align: left;
		cursor: pointer;

		&:hover {
			text-decoration: underline;
		}
	}

	// Same design as the details in FilePopup.
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 0.5rem 1.5rem;

		dt {
			font-weight: bold;
		}
	}

	.max {
		max-width: 40rem;
	}
	.m2-below {
		margin-bottom: 2rem;
	}

	.m0 {
		margin: 0;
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

	.loading {
		animation: rotate 1.2s linear infinite;
		justify-content: center;
	}

	@keyframes rotate {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}
</style>
