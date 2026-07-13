<script lang="ts">
	/* eslint-disable @typescript-eslint/no-explicit-any */
	import Divider from '$lib/components/Divider.svelte';
	import Selector from '$lib/components/Selector.svelte';
	import Dropdown from '$lib/components/Dropdown.svelte';

	import Map from './Map.svelte';
	import EdJsParser from '$lib/components/EdJsParser.svelte';
	import Chart from './Chart.svelte';
	import { onMount } from 'svelte';
	import type { GeoJSONFeature } from 'maplibre-gl';

	export let data: {
		id: number;
		__component: string;
		Mere_info: string;
		kort: any;
		ruter: any;
		bounding_box: any;
		punkter: { data: any[] };
	};

	let downloadTrigger: HTMLElement;
	let layerTrigger: HTMLElement;

	// Generate points layer
	const points = data.punkter.data.map((e) => {
		return {
			type: 'feature',
			properties: {
				name: e.attributes.Type,
				type: e.attributes.Type,
			},
			geometry: {
				coordinates: [e.attributes.Lon, e.attributes.Lat],
				type: 'Point',
			},
		};
	}) as unknown as GeoJSONFeature[];

	let selectedMap = 0;

	let selectedRoute: number;
	let route: any;
	let select = (rute: any) => {
		selectedRoute = rute.id;
		route = rute.attributes;
	};

	select(data.ruter.data[0]);

	let moreInfoVisible = false;
	let fullscreen = false;

	$: if (fullscreen) {
		window.scrollTo(0, 0);
	}

	let chartCoord: [number, number, number, number] | undefined;

	let moreInfo: HTMLElement;

	// Kommer direkte fra chatten men virker til at downloade filer. 
	const download = async (type: string) => {
		const fileUrl = route[type].data.attributes.url;

		const response = await fetch(fileUrl);
		const blob = await response.blob();

		const objectUrl = URL.createObjectURL(blob);

		const a = document.createElement('a');
		a.href = objectUrl;
		a.download = fileUrl.split('/').pop() || 'download.gpx';

		document.body.appendChild(a);
		a.click();
		document.body.removeChild(a);

		URL.revokeObjectURL(objectUrl);
	};

	onMount(() => {
		const child = moreInfo.firstChild as HTMLElement;
		const moreInfoHeight = child.clientHeight + 50;
		document.documentElement.style.setProperty('--max-height', `${moreInfoHeight}px`);
	});
</script>

<div class="ruteviser">
	<div class="top-bar" class:fullscreen>
		{#each data.ruter.data as rute, i (i)}
			{#if i !== 0} <Divider /> {/if}
			<Selector
				id={rute.id}
				selected={selectedRoute}
				onclick={() => select(rute)}
			>
				{rute.attributes.Navn}
			</Selector>
		{/each}

		<button class="download" bind:this={downloadTrigger}>
			<span class="material-icons-round"> download </span>
			<Dropdown bind:trigger={downloadTrigger}>
				<button class="d-opts" on:click={async () => await download('GPX')}>
					<span class="material-icons-round">route</span>GPX
				</button>
				<button class="d-opts" on:click={async () => await download('KML')}>
					<span class="material-icons-round">public</span>KML
				</button>
				<button class="d-opts" on:click={async () => await download('PDF')}>
					<span class="material-icons-round">description</span>PDF
				</button>
			</Dropdown>
		</button>
		<button bind:this={layerTrigger}>
			<span class="material-icons-round"> layers </span>
		</button>
		<Dropdown bind:trigger={layerTrigger}>
			{#each data.kort.data as map, i (i)}
				<button on:click={() => (selectedMap = i)} class="d-opts">{map.attributes.Navn}</button>
			{/each}
		</Dropdown>
		<button on:click={() => (fullscreen = !fullscreen)}>
			<span class="material-icons-round"> {fullscreen ? 'fullscreen_exit' : 'fullscreen'} </span>
		</button>
	</div>
	<Map
		displayTrack={route.displayTrack}
		{points}
		current={chartCoord ? [chartCoord[0], chartCoord[1]] : undefined}
		mapData={data.kort.data[selectedMap].attributes}
		bbox={data.bounding_box.data.attributes.bounds}
		width={data.bounding_box.data.attributes.Billede.data.attributes.width}
		height={data.bounding_box.data.attributes.Billede.data.attributes.height}
		{fullscreen}
	/>
	<div class="info-bar">
		<span class="material-icons-round" title="Længde">straighten</span>
		<span>{Math.round(route.distance)} m</span>
		<span class="material-symbols-rounded" title="Stigning">elevation</span>
		<span>{Math.round(route.elevation)} m</span>
		<button class:visible={moreInfoVisible} on:click={() => (moreInfoVisible = !moreInfoVisible)}
			><span class="material-icons-round"
				>{#if !moreInfoVisible}help{:else}arrow_forward_ios{/if}</span
			></button
		>
	</div>
	<div bind:this={moreInfo} class="more-info" class:visible={moreInfoVisible}>
		<EdJsParser data={JSON.parse(data.Mere_info)} />
	</div>
	<Chart dataTrack={route.dataTrack} bind:closestCoordinate={chartCoord} />
	<div class="bottom-bar">
		{#if chartCoord}
			<span class="material-icons-round"> straighten </span>
			<span>{Math.round(chartCoord[3])} m</span>
			<span class="material-symbols-rounded"> landscape </span>
			<span>{Math.round(chartCoord[2])} m.o.h.</span>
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

		button {
			display: flex;
			align-items: center;
			background-color: transparent;
			border: none;
			font-size: 1rem;
			cursor: pointer;
		}
	}

	.ruteviser {
		margin: 0.5rem auto;
		border-radius: $border-radius;

		.top-bar {
			@include bar;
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

			transition: max-height 300ms, padding 200ms ease-in; /* up */

			&.visible {
				max-height: var(--max-height, 40rem);
				padding: 0.7rem;
				transition: max-height 500ms ease-out, padding 300ms; /* down */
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
