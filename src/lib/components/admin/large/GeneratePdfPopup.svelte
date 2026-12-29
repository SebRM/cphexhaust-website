<!-- Generates a PDF of one route from a layout. It can be downloaded, used on the route or both.
     The PDF is not uploaded before the user saves the route. -->
<script lang="ts">
	import type { Course } from '#lib/types/courses.js';
	import type { Edition } from '#lib/types/editions.js';
	import type { Layout, MapLabel, PdfOptions } from '#lib/types/layouts.js';
	import type { MapLayer } from '#lib/types/maps.js';
	import type { Point } from '#lib/types/points.js';

	import { onMount } from 'svelte';
	import { getEditionOptions, isInEdition } from '#lib/functions/editions.ts';
	import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';
	import { saveToComputer } from '#lib/functions/files.ts';
	import { composePage, getLabelWidth, LABEL_HEIGHT } from '#lib/functions/layouts/composePage.ts';
	import { getDefaultMap, getMapsAndPoints, getPageContent } from '#lib/functions/layouts/getLayoutData.ts';
	import { createPageProjection, pageSizes } from '#lib/functions/layouts/pageProjection.ts';
	import { roundPosition } from '#lib/functions/maps/position.ts';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import CheckboxField from '#lib/components/admin/ui/CheckboxField.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import PagePreview from './PagePreview.svelte';

	interface Props {
		course: Course;
		onGenerated: (file: File, options: PdfOptions) => void; // Only called if the PDF should be used on the route
		close: () => void;
	}

	let { course, onGenerated, close }: Props = $props();

	// The same choices as the last time are most likely wanted.
	// svelte-ignore state_referenced_locally
	const previous = $state.snapshot(course.pdfOptions);

	let editions: Edition[] = $state.raw([]); // Those that the route is a part of
	let layouts: Layout[] = $state.raw([]);
	let maps: MapLayer[] = $state.raw([]);
	let points: Point[] = $state.raw([]);
	let status: 'loading' | 'ready' | 'failed' | 'generating' = $state('loading');
	let error = $state('');

	let layoutId = $state(previous?.layoutId);
	let editionId = $state(previous?.editionId);
	let chosenMap: string | undefined = $state(previous?.mapId); // Otherwise the first map of the edition
	let labels: MapLabel[] = $state(previous?.labels ?? []);
	let useOnRoute = $state(true);
	let useOnComputer = $state(false);

	// What was chosen the last time may have been deleted.
	let edition = $derived(editions.find(({ id }) => id === editionId) ?? editions[0]);
	let layout = $derived(layouts.find(({ id }) => id === layoutId) ?? layouts[0]);
	let map = $derived(maps.find(({ id }) => id === chosenMap) ?? getDefaultMap(maps, edition));
	let shapes = $derived(layout ? composePage(layout, getPageContent(course, edition, points, labels)) : []);

	onMount(async () => {
		try {
			const [allLayouts, allEditions, mapsAndPoints] = await Promise.all([
				getOrderedDocuments<Layout>('layouts'),
				getOrderedDocuments<Edition>('editions', ['name']),
				getMapsAndPoints()
			]);
			layouts = allLayouts;
			// A route without an edition is being prepared, most likely for the newest one.
			editions = allEditions.filter(({ id }) => isInEdition(course, id));
			if (!editions.length) editions = allEditions.slice(0, 1);
			({ maps, points } = mapsAndPoints);
			status = 'ready';
		} catch (e) {
			console.error('Could not load the layouts:', e);
			status = 'failed';
		}
	});

	const selectEdition = (value: unknown) => {
		editionId = value as string;
		chosenMap = undefined; // The map of the other edition is most likely not wanted
	};

	let svg: SVGSVGElement | undefined = $state();

	const addLabel = () => {
		const [lng, lat] = roundPosition(layout.center);
		labels.push({ text: '2 RUNDER', lng, lat });
	};

	const startDragging = (event: PointerEvent, label: MapLabel) => {
		if (event.button || !event.isPrimary || !svg) return;
		const { toPage, fromPage } = createPageProjection(layout);
		const [x, y] = toPage([label.lng, label.lat]);
		const mmPerPixel = pageSizes[layout.pageSize].width / svg.getBoundingClientRect().width;
		const controller = new AbortController();
		const { signal } = controller;

		window.addEventListener(
			'pointermove',
			({ clientX, clientY }) => {
				[label.lng, label.lat] = roundPosition(
					fromPage([x + (clientX - event.clientX) * mmPerPixel, y + (clientY - event.clientY) * mmPerPixel])
				);
			},
			{ signal }
		);
		window.addEventListener('pointerup', () => controller.abort(), { signal });
		window.addEventListener('pointercancel', () => controller.abort(), { signal });
	};

	const generate = async () => {
		if (!layout?.id || !map?.id) return;
		status = 'generating';
		error = '';
		const options: PdfOptions = {
			layoutId: layout.id,
			mapId: map.id,
			editionId: edition?.id,
			labels: $state.snapshot(labels).filter(({ text }) => text.trim())
		};
		try {
			// Loaded only now, because the PDF library is large.
			const { createPdf } = await import('#lib/functions/layouts/createPdf.ts');
			const file = await createPdf(layout, shapes, map, course.name || 'Rute');
			if (useOnComputer) saveToComputer(file, file.name);
			if (useOnRoute) onGenerated(file, options);
			close();
		} catch (e) {
			console.error('Could not generate the PDF:', e);
			error = e instanceof Error ? e.message : String(e);
			status = 'ready';
		}
	};
</script>

<Popup {close}>
	<Subtitle>Generér PDF</Subtitle>

	<div class="content">
		{#if status === 'loading'}
			<p>Henter layouts...</p>
		{:else if status === 'failed'}
			<p class="error" role="alert">Layouts og kort kunne ikke hentes. Luk vinduet, og prøv igen.</p>
		{:else if !layout}
			<p>Der er ingen layouts endnu. Lav et under <a href="/admin/ruter/layouts">Layouts</a> først.</p>
		{:else}
			<div class="fields">
				<SelectField
					label="Layout"
					bind:value={() => layout.id, (id) => (layoutId = id as string)}
					options={layouts.map(({ id, name }) => ({ value: id, label: name || 'Uden navn' }))}
				/>
				<SelectField
					label="Baggrundskort"
					bind:value={() => map?.id, (id) => (chosenMap = id as string)}
					options={maps.map(({ id, name }) => ({ value: id, label: name }))}
				/>
				{#if editions.length > 1}
					<SelectField
						label="Udgave"
						bind:value={() => edition.id, selectEdition}
						options={getEditionOptions(editions)}
					/>
				{/if}
			</div>

			<PagePreview bind:svg view={layout} {map} {shapes}>
				{#each labels as label}
					{const [x, y] = $derived(createPageProjection(layout).toPage([label.lng, label.lat]))}
					{const width = $derived(getLabelWidth(label.text))}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<rect
						class="label"
						x={x - width / 2 - 1}
						y={y - LABEL_HEIGHT / 2 - 1}
						width={width + 2}
						height={LABEL_HEIGHT + 2}
						onpointerdown={(event) => startDragging(event, label)}
					/>
				{/each}
			</PagePreview>

			<div>
				<p class="heading"><b>Tekster på ruten</b></p>
				<p>F.eks. "2 RUNDER". Træk teksterne på plads på kortet.</p>
			</div>
			{#each labels as label, i}
				<div class="label-row">
					<TextField bind:value={label.text} />
					<Button buttonColor="#c00000" textColor="#c00000" onclick={() => labels.splice(i, 1)}>Slet</Button>
				</div>
			{/each}
			<Button buttonColor="var(--theme-dark)" textColor="var(--theme-dark)" onclick={addLabel}>Tilføj tekst</Button>

			<div>
				<p class="heading"><b>Når PDF'en er lavet</b></p>
				<CheckboxField
					indepth={'Brug den på ruten, så besøgende kan hente den. Husk bagefter at trykke på "Gem".'}
					bind:value={useOnRoute}
				/>
				<CheckboxField indepth="Download den til din computer" bind:value={useOnComputer} />
			</div>

			{#if error}
				<p class="error" role="alert">{error}</p>
			{/if}

			<Button
				buttonColor="var(--theme-contrast)"
				textColor="white"
				solid
				onclick={generate}
				disabled={status === 'generating' || !map || !(useOnRoute || useOnComputer)}
			>
				<span class="material-icons-round">picture_as_pdf</span>
				&nbsp; {status === 'generating' ? 'Genererer...' : 'Generér PDF'}
			</Button>
		{/if}
	</div>
</Popup>

<style lang="scss">
	.content {
		display: flex;
		flex-flow: column nowrap;
		gap: 1rem;
		width: min(60rem, calc(100vw - 6rem)); // The popup has 2rem of padding and 1rem of space around it.
		margin-top: 1rem;

		p {
			margin: 0;
		}
		.heading {
			color: black; // Same as the labels of fields
		}

		> :global(button) {
			align-self: start;
		}
	}

	.fields {
		display: flex;
		flex-flow: row wrap;
		gap: 1rem 2rem;
	}

	.label-row {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}

	.label {
		fill: transparent;
		cursor: move;
		touch-action: none;
	}

	.error {
		color: #c00000;
	}

	@media only screen and (max-width: 767px) {
		.content {
			width: calc(100vw - 4rem); // The popup has 1rem of padding and 1rem of space around it.
		}
	}
</style>
