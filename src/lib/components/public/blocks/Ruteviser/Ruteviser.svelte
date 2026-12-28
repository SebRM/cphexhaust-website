<script lang="ts">
	import SegmentedControl from '#lib/components/public/ui/SegmentedControl.svelte';
	import Dropdown from '#lib/components/public/ui/Dropdown.svelte';
	import RichText from '#lib/components/public/large/RichText.svelte';

	import type Map from './Map.svelte';
	import Chart from './Chart.svelte';

	import type { Feature, Point } from 'geojson';
	import type { RuteviserBlock } from '#lib/types/blocks.js';
	import type { Course } from '#lib/types/courses.js';
	import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';
	import { downloadCourse, getAspectRatio } from './helpers.ts';
	import type { MapLayer } from '#lib/types/maps.js';
	import { getMapSource } from '#lib/functions/maps/getMapSource.ts';

	let { block }: { block: RuteviserBlock } = $props();

	// Define trigger button elements for download and map layer selectors
	let downloadTrigger: HTMLElement | undefined = $state();
	let layerTrigger: HTMLElement | undefined = $state();

	// The data to be retrieved and shown on the map. The map itself is loaded separately, because MapLibre is large.
	// This way it doesn't delay the data or the rest of the page, and pages without a map don't download it.
	let courses: Course[] = $state.raw([]);
	let maps: MapLayer[] = $state.raw([]);
	let points: Feature<Point>[] = $state.raw([]);
	let MapComponent: typeof Map | undefined = $state.raw();
	let status: 'loading' | 'ready' | 'failed' = $state('loading');

	// Effects only run in the browser, so nothing is fetched while rendering on the server.
	$effect(() => {
		let outdated = false;
		status = 'loading';

		Promise.all([
			getOrderedDocuments<Course>('courses', undefined, block.courseIds, true),
			getOrderedDocuments<MapLayer>('maps', undefined, block.mapLayerIds, true),
			getOrderedDocuments<Feature<Point>>('points', undefined, block.pointIds, true),
			import('./Map.svelte')
		])
			.then(([newCourses, newMaps, newPoints, mapModule]) => {
				if (outdated) return;

				courses = newCourses;
				maps = newMaps;
				points = newPoints;
				MapComponent = mapModule.default;
				selectedCourse = 0;
				selectedMap = 0;
				status = 'ready';
			})
			.catch((error) => {
				if (outdated) return;

				console.error('Could not load the courses:', error);
				status = 'failed';
			});

		return () => (outdated = true);
	});

	// Declare state for the index of the currently selected course and map layer.
	let selectedMap: number = $state(0);
	let selectedCourse: number = $state(0);
	let course: Course = $derived(courses[selectedCourse]);

	// Define boolean state for wheter more info is shown and wheter fullscreen mode is enabled.
	let moreInfoVisible = $state(false);
	let fullscreen = $state(false);

	// The point selected on the chart and shown on the map ([lng, lat] in decimal degrees)
	let selectedPoint: [number, number, number, number] | undefined = $state();

	const formatElevation = (elevation: number) =>
		elevation.toLocaleString('da-DK', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
</script>

<div class={['ruteviser', { fullscreen }]}>
	<div class="top-bar">
		{#if status === 'loading'}
			Henter ruter...
		{:else if status === 'failed'}
			Ruterne kunne ikke hentes. Prøv at genindlæse siden.
		{:else}
			<SegmentedControl label="Vælg rute" options={courses.map(({ name }) => name)} bind:selected={selectedCourse} />
		{/if}

		<button class="download" title="Download rute" bind:this={downloadTrigger}>
			<span class="material-icons-round"> download </span>
		</button>
		<Dropdown trigger={downloadTrigger}>
			<button class="d-opts" onclick={async () => await downloadCourse(course, 'GPX')}>
				<span class="material-icons-round">route</span>GPX
			</button>
			<button class="d-opts" onclick={async () => await downloadCourse(course, 'KML')}>
				<span class="material-icons-round">public</span>KML
			</button>
			<button class="d-opts" onclick={async () => await downloadCourse(course, 'PDF')}>
				<span class="material-icons-round">description</span>PDF
			</button>
		</Dropdown>
		<button title="Vælg kort" bind:this={layerTrigger}>
			<span class="material-icons-round"> layers </span>
		</button>
		<Dropdown trigger={layerTrigger}>
			{#each maps as map, i (i)}
				<button onclick={() => (selectedMap = i)} class="d-opts">{map.displayName || map.name}</button>
			{/each}
		</Dropdown>
		<button title={fullscreen ? 'Luk fuld skærm' : 'Fuld skærm'} onclick={() => (fullscreen = !fullscreen)}>
			<span class="material-icons-round"> {fullscreen ? 'fullscreen_exit' : 'fullscreen'} </span>
		</button>
	</div>
	{#if status !== 'ready' || !MapComponent}
		<!-- Takes up the same space as the map, so the page doesn't jump when it appears. -->
		<div style:aspect-ratio={getAspectRatio(block.bounds)}></div>
	{:else}
		<MapComponent
			displayTrack={JSON.parse(course.displayTrack ?? '')}
			{points}
			{selectedPoint}
			mapSource={getMapSource(maps[selectedMap])}
			bounds={block.bounds}
			{fullscreen}
		/>

		<div class="info-bar">
			<div class={['stats', { replaceable: selectedPoint }]}>
				<span class="material-icons-round" title="Længde">straighten</span>
				<span>{course?.distance ? Math.round(course.distance) + ' m' : ''}</span>
				<span class="material-symbols-rounded" title="Stigning">elevation</span>
				<span>{course?.elevation ? Math.round(course.elevation) + ' m' : ''}</span>
			</div>
			{#if selectedPoint}
				<!-- The dot matches the one that marks the point on the chart and the map. -->
				<div class="stats">
					<span class="dot"></span>
					<span class="material-icons-round" title="Afstand fra start">straighten</span>
					<span>{Math.round(selectedPoint[3])} m</span>
					<span class="material-symbols-rounded" title="Højde over havet">landscape</span>
					<span>{formatElevation(selectedPoint[2])} m.o.h.</span>
					<!-- A mouse can just leave the chart to remove the point. -->
					<button class="remove-point" title="Fjern punkt" onclick={() => (selectedPoint = undefined)}>
						<span class="material-icons-round">close</span>
					</button>
				</div>
			{/if}
			<button
				title="Hjælp"
				class={['help', { visible: moreInfoVisible }]}
				onclick={() => (moreInfoVisible = !moreInfoVisible)}
			>
				<span class="material-icons-round">
					{#if !moreInfoVisible}
						help
					{:else}
						arrow_forward_ios
					{/if}
				</span>
			</button>
		</div>
		<div class={['more-info', { visible: moreInfoVisible }]}>
			<!-- TODO: Make this editable in admin panel -->
			<!-- <RichText richText={{ time: 0, version: '', blocks: [] }} /> -->
			{#if ['OpenStreetMap', 'OpenTopoMap'].includes(maps[selectedMap].name)}
				<p>&copy; OpenStreetMap bidragsydere.</p>
			{/if}
			<p>Brug download-knappen i øverste højre hjørne til at downloade den valgte rute som GPX, KML og PDF.</p>
			<p>
				<b>Signaturforklaring<br /></b>
				<img src="/point-icons/p.png" class="point-icon" alt="Parkering" /> Parkering<br />
				<img src="/point-icons/sp.png" class="point-icon" alt="Stævneplads" /> Stævneplads<br />
				<img src="/point-icons/bs.png" class="point-icon" alt="Bakkespurt" /> Bakkespurt<br />
				<img src="/point-icons/vp.png" class="point-icon" alt="Væskepost" /> Væskeposter<br />
				<img src="/point-icons/s.png" class="point-icon" alt="Start" /> Start<br />
				<img src="/point-icons/m.png" class="point-icon" alt="Mål" /> Mål
			</p>
			<p>
				Hold musen over et punkt på kortet, eller tryk på det, for at se dets navn. Åbn fuld skærm for at få et større
				kort.
			</p>
			<p>21 km-ruten løber to omgange i det østlige Ravnholm og to omgange i Geel Skov.</p>
			<p>
				Træk fingeren hen over højdeprofilen, eller hold musen over den, for at se stedet på kortet. Med mus kan du
				klikke for at få punktet til at blive.
			</p>
		</div>

		<Chart dataTrack={JSON.parse(course.dataTrack ?? '{}')} bind:closestCoordinate={selectedPoint} />
	{/if}
</div>

<style lang="scss">
	$border: 1px solid var(--theme-light);

	/* Small screens and touch screens, where buttons must be large enough for a finger. */
	$touch: 'only screen and (max-width: 650px), (pointer: coarse)';

	@mixin bar {
		height: var(--bar-height);
		flex-shrink: 0;
		padding: 0 var(--side-padding);
		box-sizing: border-box;
		display: flex;
		align-items: center;
	}

	@mixin bar-buttons {
		button {
			display: flex;
			align-items: center;
			background-color: transparent;
			color: inherit;
			border: none;
			font-size: 1rem;
			cursor: pointer;

			@media #{$touch} {
				min-width: 2.75rem;
				min-height: 2.75rem;
				justify-content: center;
			}
		}
	}

	.ruteviser {
		--side-padding: 0.7rem;
		--bar-height: 2.2rem;
		--icon-inset: 0rem; /* The space between an icon and the edge of its button */

		width: calc(100% - 2rem);
		max-width: var(--page-max-width);
		box-sizing: border-box;
		margin: 0.5rem auto;

		border: $border;
		border-radius: 0.3rem;
		overflow: hidden; /* Keeps the corners of the content inside the rounded border */

		/* Fills the full width of small screens, so only the horizontal borders are needed. */
		@media only screen and (max-width: 650px) {
			--side-padding: 1rem; /* Aligned with the text on the page */
			width: 100%;
			border-left: none;
			border-right: none;
			border-radius: 0;
		}

		@media #{$touch} {
			--bar-height: 3rem;
			--icon-inset: 0.625rem;
		}

		/* The map takes up the space that is left by the bars and a low chart. */
		&.fullscreen {
			position: fixed;
			z-index: 2000; /* Above the header */
			inset: 0;
			width: auto;
			max-width: none;
			margin: 0;
			border: none;
			border-radius: 0;
			background-color: white;
			display: flex;
			flex-direction: column;

			:global(.chart) {
				flex-shrink: 0;
				height: clamp(110px, 25dvh, 220px);
			}

			.more-info {
				flex-shrink: 0;

				&.visible {
					max-height: 45dvh;
					overflow-y: auto;
				}
			}
		}

		.top-bar {
			@include bar;
			@include bar-buttons;
			background-color: var(--theme-dark);
			color: white;

			button {
				margin-left: 0.2rem;

				@media #{$touch} {
					margin-left: 0;
				}

				&.download {
					margin-left: auto;
				}
			}

			/* Aligns the last icon with the edge of the content */
			> button:last-child {
				margin-right: calc(-1 * var(--icon-inset));
			}
		}

		.top-bar .d-opts {
			margin: 0.1rem;
			display: flex;
			flex-direction: row;
			gap: 0.3rem;

			@media #{$touch} {
				padding: 0 0.75rem;
				justify-content: flex-start;
			}
		}

		.info-bar {
			@include bar;
			@include bar-buttons;
			border-top: $border;
			border-bottom: $border;

			gap: 1.5rem;
			color: black;

			.stats {
				display: flex;
				align-items: center;
				gap: 0.2rem;
				white-space: nowrap;
				font-variant-numeric: tabular-nums; /* The numbers don't move while they change */

				/* Space between each icon with its value */
				span + .material-symbols-rounded {
					margin-left: 1rem;
				}
			}

			.dot {
				width: 0.6rem;
				height: 0.6rem;
				margin-right: 0.3rem;
				border-radius: 50%;
				background-color: var(--theme-contrast);
			}

			/* There isn't room for both on small screens, so the selected point is shown instead of the totals. */
			@media only screen and (max-width: 650px) {
				gap: 0.5rem;

				.replaceable {
					display: none;
				}
			}

			.remove-point {
				display: none;

				@media (hover: none) {
					display: flex;
				}
			}

			.help {
				margin-left: auto;
				margin-right: calc(-1 * var(--icon-inset));
				transition: rotate 400ms ease-out;

				&.visible {
					rotate: 270deg;
				}
			}
		}

		.more-info {
			padding: 0 var(--side-padding);
			box-sizing: border-box;
			max-height: 0;
			overflow: hidden;

			transition:
				max-height 300ms,
				padding 200ms ease-in; /* up */

			p {
				color: black;
			}

			.point-icon {
				height: 1rem;
			}

			&.visible {
				max-height: 40rem;
				padding: 0.7rem var(--side-padding);
				border-bottom: $border;
				transition:
					max-height 500ms ease-out,
					padding 300ms; /* down */
			}
		}
	}

	/* The page behind shouldn't scroll. */
	:global(body:has(.ruteviser.fullscreen)) {
		overflow: hidden;
	}
</style>
