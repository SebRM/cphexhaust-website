<script lang="ts">
	import type { PageServerData } from './$types';
	import type { FileMetadata } from '#lib/types/fileMetadata.js';
	import type { PdfOptions } from '#lib/types/layouts.js';

	import { getEditionOptions } from '#lib/functions/editions.ts';
	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';
	import { isUploadPending, queueUpload } from '#lib/functions/fileUpload.ts';
	import { validateFile } from '#lib/functions/validateFile.ts';
	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import MultiSelectField from '#lib/components/admin/ui/MultiSelectField.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import FileField from '#lib/components/admin/ui/FileField.svelte';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import GeneratePdfPopup from '#lib/components/admin/large/GeneratePdfPopup.svelte';
	import CourseCalculationPopup from '#lib/components/admin/large/CourseCalculationPopup.svelte';
	import courseCalculator from '#lib/functions/courses/courseCalculator.ts';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		{ id: data.id, course: data.course },
		async (d) => {
			await saveData(`/admin/api/courses/${d.id}`, $state.snapshot(d.course));
		}
	);

	let course = $derived(edit.data.course);

	let calculatedAtDateObject = $derived(new Date(course.calculatedAt ?? 0));
	let isCalculating = $state(false);
	let calculationLogs = $state<string[]>([]);
	let showExplanation = $state(false);

	let input: HTMLInputElement;
	let chosenFile: File | undefined = $state.raw(); // Used by the next calculation

	const chooseFile = () => {
		const file = input.files?.item(0);
		if (!file) return;
		input.value = ''; // Otherwise nothing happens if the same file is chosen again.

		const error = validateFile(file, COURSE_FILES);
		if (error) return alert(error);

		chosenFile = file;
		calculationLogs = [];
	};

	const COURSE_FILES = '.gpx,.kml';
	let storedFile = $derived([course.kml, course.gpx].find((file) => file?.address));
	let canCalculate = $derived(!isCalculating && Boolean(chosenFile || storedFile));

	let showPdfPopup = $state(false);
	let canGeneratePdf = $derived(!isCalculating && Boolean(course.displayTrack));

	const useGeneratedPdf = (file: File, options: PdfOptions) => {
		course.pdf = queueUpload(file, 'generated/courses/');
		course.pdfOptions = options;
		course.pdfGeneratedAt = Date.now();
	};

	// Used when the user uploads or deletes the PDF.
	const setPdf = (file: FileMetadata | undefined) => {
		if (!file) return;
		if (file.address !== course.pdf?.address) course.pdfGeneratedAt = null;
		course.pdf = file;
	};

	const formatMetres = (metres: number | undefined) =>
		metres === undefined ? 'Ukendt' : `${Math.round(metres * 100) / 100} m`;

	const calculate = async () => {
		isCalculating = true;
		calculationLogs = [];

		const log = (message: string) => {
			calculationLogs.push(message);
		};

		try {
			const calculated = await courseCalculator($state.snapshot(course), log, chosenFile);
			// Not the whole course, since the user may have changed eg. the name in the meantime.
			const { name, editionIds, pdf, pdfOptions, pdfGeneratedAt, ...changes } = calculated;
			Object.assign(edit.data.course, changes);
			chosenFile = undefined;
			log('Beregning færdig. Husk at gemme, når resultatet ser rigtigt ud.');
		} catch (error) {
			log(`Der opstod en fejl: ${error instanceof Error ? error.message : String(error)}`);
			console.error(error);
		} finally {
			isCalculating = false;
		}
	};
</script>

<EditPageTopBar {...edit} title="Redigér rute" backLink="/admin/ruter" id={edit.data.id} />

<div class="fields">
	<TextField label="Navn" bind:value={course.name} />
	<MultiSelectField
		label="Udgaver"
		options={getEditionOptions(data.editions)}
		bind:values={course.editionIds}
		emptyText="Vises ikke"
	/>
</div>

<div class="spacing-05"></div>

<p class="max m0">
	Ruten vises på den offentlige side, når den er beregnet, og en af dens udgaver er valgt under "Vis udgaver" i
	ruteviseren.
</p>

<div class="spacing-2"></div>

<Subtitle>Beregning og generering</Subtitle>

<div class="spacing-05"></div>

<input type="file" hidden bind:this={input} onchange={chooseFile} accept={COURSE_FILES} />

<div class="buttons">
	<Button
		buttonColor={!isCalculating ? 'var(--theme-contrast)' : 'gray'}
		textColor={!isCalculating ? 'var(--theme-contrast)' : 'gray'}
		onclick={() => input.click()}
		disabled={isCalculating}
	>
		<span class="material-icons-round">attach_file</span>
		{storedFile || chosenFile ? 'Vælg ny GPX- eller KML-fil' : 'Vælg GPX- eller KML-fil'}
	</Button>
	<Button
		buttonColor={canCalculate ? 'var(--theme-contrast)' : 'gray'}
		textColor={canCalculate ? 'var(--theme-contrast)' : 'gray'}
		onclick={calculate}
		disabled={!canCalculate}
	>
		{#if isCalculating}
			<span class="material-icons-round loading">loop</span>
		{:else}
			<span class="material-icons-round">bar_chart</span>
		{/if}
		&nbsp; Beregn
	</Button>
	<Button
		buttonColor={canGeneratePdf ? 'var(--theme-contrast)' : 'gray'}
		textColor={canGeneratePdf ? 'var(--theme-contrast)' : 'gray'}
		onclick={() => (showPdfPopup = true)}
		disabled={!canGeneratePdf}
	>
		<span class="material-icons-round">picture_as_pdf</span>
		&nbsp; Generér PDF
	</Button>
</div>

<div class="spacing-05"></div>

{#if chosenFile}
	<p class="max"><b>{chosenFile.name}</b> er valgt. Tryk på "Beregn" for at bruge den.</p>
{/if}

<p class="max m2-below">
	Beregningen finder rutens længde, stigning og højdeprofil og laver både en GPX- og en KML-fil. Intet bliver gemt, før
	du trykker på "Gem". Uden en ny fil beregnes ruten igen ud fra den nuværende.
	<button class="link" onclick={() => (showExplanation = true)}>Læs mere om, hvordan beregningen foregår</button>.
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

<div class="spacing-2"></div>

<Subtitle>Filer</Subtitle>

<div class="spacing-05"></div>

<div class="fields">
	<FileField label="GPX" bind:file={course.gpx} canChange={false} />
	<FileField label="KML" bind:file={course.kml} canChange={false} />
	<FileField label="PDF" path="uploads/courses/" accept=".pdf" bind:file={() => course.pdf, setPdf} />
</div>

{#if course.pdf?.address && course.pdfGeneratedAt && (course.calculatedAt ?? 0) > course.pdfGeneratedAt}
	<div class="spacing-05"></div>
	<p class="max warning">
		Ruten er beregnet igen, efter at PDF'en blev lavet. Generér en ny PDF, hvis ruten er ændret.
	</p>
{:else if course.pdf?.address && isUploadPending(course.pdf.address)}
	<div class="spacing-05"></div>
	<p class="max">Husk at gemme for at bruge den nye PDF.</p>
{/if}

{#if showPdfPopup}
	<GeneratePdfPopup {course} onGenerated={useGeneratedPdf} close={() => (showPdfPopup = false)} />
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

	.warning {
		color: #c00000;
		margin: 0;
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

	.buttons {
		display: flex;
		flex-flow: row wrap;
		gap: 1rem;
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

	@media only screen and (max-width: 767px) {
		.fields {
			flex-flow: column nowrap;
			gap: 1rem;
		}

		// Filenames in the log can be long.
		code {
			overflow-wrap: anywhere;
		}
	}
</style>
