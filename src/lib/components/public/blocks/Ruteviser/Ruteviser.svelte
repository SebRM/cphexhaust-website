<script lang="ts">
	import Divider from '#lib/components/Divider.svelte';
	import Selector from '#lib/components/Selector.svelte';
	import Dropdown from '#lib/components/Dropdown.svelte';
	import RichText from '#lib/components/public/large/RichText.svelte';

	import type Map from './Map.svelte';
	import Chart from './Chart.svelte';

	import { onMount } from 'svelte';

	import type { Feature, Point } from 'geojson';
	import type { RuteviserBlock } from '#lib/types/blocks.js';
	import type { Course } from '#lib/types/courses.js';
	import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';
	import { downloadCourse, getAspectRatio } from './helpers';
	import type { MapLayer } from '#lib/types/maps.js';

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
	<div class={['top-bar', { fullscreen }]}>
		{#if status === 'loading'}
			Henter ruter...
		{:else if status === 'failed'}
			Ruterne kunne ikke hentes. Prøv at genindlæse siden.
		{:else}
			{#each courses as courseToDisplay, i (i)}
				{#if i !== 0}
					<Divider />
				{/if}
				<Selector id={i} selected={selectedCourse} onclick={() => select(i)}>
					{courseToDisplay.name}
				</Selector>
			{/each}
		{/if}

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
				<button onclick={() => (selectedMap = i)} class="d-opts">{map.displayName || map.name}</button>
			{/each}
		</Dropdown>
		<button onclick={() => (fullscreen = !fullscreen)}>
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
			mapSource={maps[selectedMap].source}
			bounds={block.bounds}
			{fullscreen}
		/>

		<div class="info-bar">
			<span class="material-icons-round" title="Længde">straighten</span>
			<span>{course?.distance ? Math.round(course.distance) + ' m' : ''}</span>
			<span class="material-symbols-rounded" title="Stigning">elevation</span>
			<span>{course?.elevation ? Math.round(course.elevation) + ' m' : ''}</span>
			<button class={{ visible: moreInfoVisible }} onclick={() => (moreInfoVisible = !moreInfoVisible)}>
				<span class="material-icons-round">
					{#if !moreInfoVisible}
						help
					{:else}
						arrow_forward_ios
					{/if}
				</span>
			</button>
		</div>
		<div bind:this={moreInfo} class={['more-info', { visible: moreInfoVisible }]}>
			<!-- TODO: Make this editable in admin panel -->
			<!-- <RichText richText={{ time: 0, version: '', blocks: [] }} /> -->
			 {#if ['OpenStreetMap', 'OpenTopoMap'].includes(maps[selectedMap].name)}
				<p>&copy; OpenStreetMap bidragsydere. </p>
			{/if}
			<p>
				Ruterne er de endelige ruter, som løbes d. 20. juni 2026. Brug download-knappen i øverste højre hjørne til at downloade den 
				valgte rute som GPX, KML og PDF.
			</p>
			<p>
				<b>Signaturforklaring<br/></b>
				<img src="/point-icons/p.png" class="point-icon" alt="Parkering" /> Parkering<br/>
				<img src="/point-icons/sp.png" class="point-icon" alt="Stævneplads" /> Stævneplads<br/>
				<img src="/point-icons/bs.png" class="point-icon" alt="Ballespurt" /> Bakkespurt<br/>
				<img src="/point-icons/vp.png" class="point-icon" alt="Væskepost" /> Væskeposter<br/>
				<img src="/point-icons/s.png" class="point-icon" alt="Start" /> Start<br/>
				<img src="/point-icons/m.png" class="point-icon" alt="Mål" /> Mål
			</p>
			<p>Zoom ind for at se navne på punkterne.</p>
			<p>21 km-ruten løber to omgange i det østlige Ravnholm og to omgange i Geel Skov.</p>
			<p>Hold musen henover højdeprofilen herunder for at få markeret lokationen på kortet. Tryk med musen for at få den til at blive.&nbsp;</p>
			<p>Kort og højdeprofil virker bedst på computeren.</p>
		</div>

		<Chart dataTrack={JSON.parse(course.dataTrack ?? '{}')} bind:closestCoordinate={selectedPoint} />
	{/if}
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

			p {
					color: black;
				}

			.point-icon {
				height: 1rem;
			}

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
