<script lang="ts">
	import Divider from '$lib/components/Divider.svelte';
	import Selector from '$lib/components/Selector.svelte';
	import Dropdown from '$lib/components/Dropdown.svelte';
	import RichText from '$lib/components/public/large/RichText.svelte';

	import Map from './Map.svelte';
	import Chart from './Chart.svelte';

	import { onMount } from 'svelte';

	import type { SourceSpecification } from 'maplibre-gl';
	import type { Feature, Point } from 'geojson';
	import type { RuteviserBlock } from '$lib/types/blocks';
	import type { Course } from '$lib/types/courses';
	import { getOrderedDocuments } from '$lib/functions/getOrderedDocuments';
	import { downloadCourse } from './helpers';

	let { block }: { block: RuteviserBlock } = $props();

	// Define trigger button elements for download and map layer selectors
	let downloadTrigger: HTMLElement | undefined = $state();
	let layerTrigger: HTMLElement | undefined = $state();

	// Declare placeholders for the data to be retrieved and showed on the map
	let courses: Course[] = $state([]);
	let maps: SourceSpecification[] = $state([]);
	let points: Feature<Point>[] = $state([]);

	// temp
	maps = [
		{
			type: 'raster',
			minzoom: 12,
			maxzoom: 19,
			tiles: ['https://storage.googleapis.com/cet-website/tiles/Orienteringskort 2026/{z}/{x}/{y}.png'],
			tileSize: 256
		},
		{
			type: 'raster',
			minzoom: 13,
			maxzoom: 19,
			tiles: ['https://storage.googleapis.com/cet-website-uploads/tile/Orienteringskort/{z}/{x}-{y}.png'],
			tileSize: 256
		},
		{
			type: 'raster',
			minzoom: 0,
			maxzoom: 20,
			tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
			tileSize: 256
		},
		{
			type: 'raster',
			minzoom: 0,
			maxzoom: 20,
			tiles: ['https://tile.opentopomap.org/{z}/{x}/{y}.png'],
			tileSize: 256
		},
		{
			type: 'raster',
			minzoom: 0,
			maxzoom: 20,
			tiles: [
				'https://services.datafordeler.dk/GeoDanmarkOrto/orto_foraar_webm/1.0.0/WMTS?username=WNGJLETIUM&password=v9Ti_D_0W3p8tV.hG4&SERVICE=WMTS&REQUEST=GetTile&TILEMATRIXSET=DFD_GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image%2Fjpeg&STYLE=default&VERSION=1.0.0&Layer=orto_foraar_webm'
			],
			tileSize: 256
		},
		{
			type: 'raster',
			minzoom: 0,
			maxzoom: 20,
			tiles: ['https://mt1.google.com/vt/lyrs=r&x={x}&y={y}&z={z}'],
			tileSize: 256
		},
		{
			type: 'raster',
			minzoom: 0,
			maxzoom: 20,
			tiles: ['https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}'],
			tileSize: 256
		},
		{
			type: 'raster',
			minzoom: 0,
			maxzoom: 20,
			tiles: ['https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}'],
			tileSize: 256
		}
	];
	points = [
		{
			type: 'Feature',
			properties: { name: 'Bakkespurt', type: 'Bakkespurt' },
			geometry: { coordinates: [12.486611366271973, 55.80694580078125], type: 'Point' }
		},
		{
			type: 'Feature',
			properties: { name: 'Parkering', type: 'Parkering' },
			geometry: { coordinates: [12.510723114013672, 55.80906677246094], type: 'Point' }
		},
		{
			type: 'Feature',
			properties: { name: 'Stævneplads 2026', type: 'Stævneplads' },
			geometry: { coordinates: [12.513099670410156, 55.80799865722656], type: 'Point' }
		},
		{
			type: 'Feature',
			properties: { name: 'Væskepost 1 (2026-)', type: 'Væskepost' },
			geometry: { coordinates: [12.513099670410156, 55.8047981262207], type: 'Point' }
		},
		{
			type: 'Feature',
			properties: { name: 'Væskepost 2', type: 'Væskepost' },
			geometry: { coordinates: [12.498085975646973, 55.8037223815918], type: 'Point' }
		},
		{
			type: 'Feature',
			properties: { name: 'Væskepost 3', type: 'Væskepost' },
			geometry: { coordinates: [12.486538887023926, 55.80653381347656], type: 'Point' }
		}
	];

	// Define and invoke function to get data for the component for the variables declared above
	const dataPromise = (async () => {
		courses = await getOrderedDocuments<Course>('courses', undefined, block.courseIds, true);

		// TODO: Get maps and points data
	})();

	// Declare state for the index of the currently selected course and map layer.
	let selectedMap: number = $state(0);
	let selectedCourse: number = $state(0);
	let course: Course = $derived(courses[selectedCourse]);

	let select = (courseIndex: number) => {
		selectedCourse = courseIndex;
	};

	// Define boolean state for wheter more info is shown and wheter fullscreen mode is enabled.
	let moreInfoVisible = $state(false);
	let fullscreen = $state(false);

	// Avoids issue with map being shown on only part of page when full screen is selected.
	$effect(() => {
		if (fullscreen) {
			window.scrollTo(0, 0);
		}
	});

	// The point selected on the chart and shown on the map ([lng, lat] in decimal degrees)
	let selectedPoint: [number, number, number, number] | undefined = $state();

	// Binding target for "moreInfo" element, in order to set max height for smooth animation.
	let moreInfo: HTMLElement | undefined = $state();

	onMount(() => {
		if (!moreInfo) return;
		const childEl = moreInfo.firstChild as HTMLElement | null;
		if (!childEl) return;
		const moreInfoHeight = childEl.clientHeight + 50;
		document.documentElement.style.setProperty('--max-height', `${moreInfoHeight}px`);
	});
</script>

<div class="ruteviser">
	<div class="top-bar" class:fullscreen>
		{#await dataPromise}
			Henter ruter...
		{:then}
			{#each courses as courseToDisplay, i (i)}
				{#if i !== 0}
					<Divider />
				{/if}
				<Selector id={i} selected={selectedCourse} onclick={() => select(i)}>
					{courseToDisplay.name}
				</Selector>
			{/each}
		{/await}

		<button class="download" bind:this={downloadTrigger}>
			<span class="material-icons-round"> download </span>
		</button>
		<Dropdown bind:trigger={downloadTrigger}>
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
		<button bind:this={layerTrigger}>
			<span class="material-icons-round"> layers </span>
		</button>
		<Dropdown bind:trigger={layerTrigger}>
			{#each maps as map, i (i)}
				<button onclick={() => (selectedMap = i)} class="d-opts">Placeholder {map}</button>
			{/each}
		</Dropdown>
		<button onclick={() => (fullscreen = !fullscreen)}>
			<span class="material-icons-round"> {fullscreen ? 'fullscreen_exit' : 'fullscreen'} </span>
		</button>
	</div>
	{#await dataPromise then _}
		<Map
			displayTrack={JSON.parse(course.displayTrack ?? '')}
			{points}
			{selectedPoint}
			mapSource={maps[selectedMap]}
			bounds={block.bounds}
			{fullscreen}
		/>

		<div class="info-bar">
			<span class="material-icons-round" title="Længde">straighten</span>
			<span>{course?.distance ? Math.round(course.distance) + ' m' : ''}</span>
			<span class="material-symbols-rounded" title="Stigning">elevation</span>
			<span>{course?.elevation ? Math.round(course.elevation) + ' m' : ''}</span>
			<button class:visible={moreInfoVisible} onclick={() => (moreInfoVisible = !moreInfoVisible)}>
				<span class="material-icons-round">
					{#if !moreInfoVisible}
						help
					{:else}
						arrow_forward_ios
					{/if}
				</span>
			</button>
		</div>
		<div bind:this={moreInfo} class="more-info" class:visible={moreInfoVisible}>
			<RichText richText={{ time: 0, version: '', blocks: [] }} />
		</div>

		<Chart dataTrack={JSON.parse(course.dataTrack ?? '{}')} bind:closestCoordinate={selectedPoint} />
	{/await}
	<div class="bottom-bar">
		{#if selectedPoint}
			<span class="material-icons-round"> straighten </span>
			<span>{Math.round(selectedPoint[3])} m</span>
			<span class="material-symbols-rounded"> landscape </span>
			<span>{Math.round(selectedPoint[2])} m.o.h.</span>
		{/if}
	</div>
</div>

<style lang="scss">
	$border-radius: 1.2rem;

	@mixin bar {
		height: 2.2rem;
		padding: 0.7rem;
		box-sizing: border-box;
		background-color: var(--theme-light);
		display: flex;
		align-items: center;
	}

	@mixin bar-buttons {
		button {
			display: flex;
			align-items: center;
			background-color: transparent;
			color: black;
			border: none;
			font-size: 1rem;
			cursor: pointer;
		}
	}

	.ruteviser {
		max-width: var(--page-max-width);
		padding: 0 1rem;

		margin: 0.5rem auto;
		border-radius: $border-radius;

		.top-bar {
			@include bar;
			@include bar-buttons;
			border-radius: $border-radius $border-radius 0 0;

			button {
				margin-left: 0.2rem;

				&.download {
					margin-left: auto;
				}
			}

			&.fullscreen {
				position: absolute;
				z-index: 20;
				width: 100vw;
				top: 0;
				left: 0;
				border-radius: 0;
			}
		}

		.d-opts {
			margin: 0.1rem;
			display: flex;
			flex-direction: row;
			gap: 0.3rem;
		}

		.info-bar {
			@include bar;
			@include bar-buttons;

			gap: 0.2rem;

			:nth-child(2) {
				margin-right: 1rem;
			}

			:last-child {
				margin-left: auto;
				transition: rotate 400ms ease-out;

				&.visible {
					rotate: 270deg;
				}
			}
		}

		.more-info {
			padding: 0 0.7rem;
			box-sizing: border-box;
			background-color: var(--theme-light);
			max-height: 0;
			overflow: hidden;

			transition:
				max-height 300ms,
				padding 200ms ease-in; /* up */

			&.visible {
				max-height: var(--max-height, 40rem);
				padding: 0.7rem;
				transition:
					max-height 500ms ease-out,
					padding 300ms; /* down */
			}
		}

		.bottom-bar {
			@include bar;
			border-radius: 0 0 $border-radius $border-radius;
			margin-top: -0.25rem; /* No idea why but I need to do this or there is a gap */
			gap: 0.2rem;

			:nth-child(2) {
				margin-right: 1rem;
			}
		}
	}
</style>
