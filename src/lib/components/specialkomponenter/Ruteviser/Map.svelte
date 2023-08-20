<script lang="ts">
	import { onMount } from 'svelte';
	import maplibregl from 'maplibre-gl';
	import type { GeoJSONFeature, Map, StyleSpecification } from 'maplibre-gl';

	export let displayTrack: GeoJSONFeature;
	//export let start: [number, number];
	//export let finish: [number, number];
	export let mapData: { XYZ: string; minZoom: number; maxZoom: number; tileSize: number };
	export let bbox: [number, number, number, number];
	export let width: number;
	export let height: number;
	export let fullscreen: boolean;

	let map: Map;

	let style: StyleSpecification;
	$: style = {
		version: 8,
		sources: {
			rasterMap: {
				type: 'raster',
				tiles: [mapData.XYZ],
				minzoom: mapData.minZoom,
				maxzoom: mapData.maxZoom,
				tileSize: mapData.tileSize,
			},
			route: {
				type: 'geojson',
				data: displayTrack,
			},
		},
		layers: [
			{
				type: 'background',
				id: 'background',
				paint: {
					'background-color': '#fff',
				},
			},
			{
				type: 'raster',
				id: 'rasterMap',
				source: 'rasterMap',
			},
			{
				type: 'line',
				id: 'route',
				source: 'route',
				paint: {
					'line-color': '#ff0000',
					'line-width': 6,
					'line-opacity': 0.6,
				},
			},
		],
	};

	$: if (map) {
		map.setStyle(style);
	}

	// Define the bounds
	const bounds = new maplibregl.LngLatBounds(
		new maplibregl.LngLat(bbox[0], bbox[1]),
		new maplibregl.LngLat(bbox[2], bbox[3])
	);

	// Bound to the element to set aspect ratio
	let mapObj: HTMLElement;

	onMount(() => {
		mapObj.style.aspectRatio = `${width} / ${height}`;

		// Initiate map with settings and layers.
		map = new maplibregl.Map({
			style,
			container: 'map',
			maxBounds: bounds,
		});

		// Set min zoom when map loads to avoid problem with zoom responsibility if zoomed the wrong way.
		map.on('load', function () {
			map.setMinZoom(map.getZoom());
		});
	});
</script>

<svelte:head>
	<link href="https://unpkg.com/maplibre-gl@latest/dist/maplibre-gl.css" rel="stylesheet" />
</svelte:head>

<div id="map" class:fullscreen bind:this={mapObj} />

<style lang="scss">
	#map.fullscreen {
		position: absolute;
		height: calc(100vh - 2.2rem);
		width: 100vw;
		top: 2.2rem;
		left: 0;
	}
</style>
