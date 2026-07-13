<script lang="ts">
	import { run } from 'svelte/legacy';

	import { onMount } from 'svelte';
	import maplibregl from 'maplibre-gl';
	import type { GeoJSONFeature, Map, StyleSpecification } from 'maplibre-gl';

	interface Props {
		displayTrack: GeoJSONFeature;
		points: GeoJSONFeature[];
		current: [number, number] | undefined;
		mapData: { XYZ: string; minZoom: number; maxZoom: number; tileSize: number };
		bbox: [number, number, number, number];
		width: number;
		height: number;
		fullscreen: boolean;
	}

	let {
		displayTrack,
		points,
		current,
		mapData,
		bbox,
		width,
		height,
		fullscreen
	}: Props = $props();

	let map: Map | undefined = $state();

	let style: StyleSpecification = $derived(
		{
			version: 8,
			glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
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
				points: {
					type: 'geojson',
					data: {
						type: 'FeatureCollection',
						features: [
							...points,
							{
								type: 'feature',
								properties: {
									name: 'Start',
									type: 'Start',
								},
								geometry: {
									coordinates: (displayTrack.geometry.type === 'LineString'
										? displayTrack.geometry.coordinates
										: [])[0],
									type: 'Point',
								},
							},
							{
								type: 'feature',
								properties: {
									name: 'Mål',
									type: 'Mål',
								},
								geometry: {
									coordinates: (displayTrack.geometry.type === 'LineString'
										? displayTrack.geometry.coordinates
										: [])[
										(displayTrack.geometry.type === 'LineString'
											? displayTrack.geometry.coordinates.length
											: 0) - 1
									], // this shit is hacked together to get rid of a typescript error. Just gets last coords in the linestring
									type: 'Point',
								},
							},
						],
					},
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
				{
					type: 'symbol',
					id: 'points',
					source: 'points',
					layout: {
						'icon-image': ['get', 'type'],
						'icon-size': 0.18,
						'icon-allow-overlap': true,
						'text-field': ['get', 'name'],
						'text-anchor': 'bottom',
						'text-offset': [0, -1],
						'text-allow-overlap': true,
					},
					paint: {
						'text-halo-color': '#fff',
						'text-halo-blur': 10,
						'text-halo-width': 100,
						'text-color': '#000',
						'text-opacity': ['interpolate', ['linear'], ['zoom'], 16.5, 0, 17, 1],
					},
				},
			],
		}
	);

	$effect(() => {
		if (map) {
			map.setStyle(style);
		}
	});

	let currentMarker: maplibregl.Marker | undefined = $state();

	// Reactively listen to changes in 'current' and render them on the map
	$effect(() => {
		if (map && current) {
			// If there's an existing marker, remove it
			if (currentMarker) {
				currentMarker.addTo(map);
				currentMarker.setLngLat(current);
			} else {
				// Make an element as marker.
				const el = document.createElement('div');
				el.style.width = '0.5rem';
				el.style.height = '0.5rem';
				el.style.borderRadius = '50%';
				el.style.backgroundColor = 'var(--theme-light)';
				el.style.border = '2px solid black';
				el.title = `N${Math.round(current[1] * 1000_000) / 1000_000}, E${Math.round(current[0] * 1000_000) / 1000_000}`;

				// Add the new 'current' point as a marker on the map
				currentMarker = new maplibregl.Marker({ element: el }).setLngLat(current).addTo(map);
			}
		} else if (map && currentMarker) {
			currentMarker.remove();
		}
	});

	// Define the bounds
	const bounds = new maplibregl.LngLatBounds(
		// svelte-ignore state_referenced_locally
		new maplibregl.LngLat(bbox[0], bbox[1]),
		// svelte-ignore state_referenced_locally
		new maplibregl.LngLat(bbox[2], bbox[3])
	);

	// Bound to the element to set aspect ratio
	let mapObj: HTMLElement | undefined = $state();

	// Define icon images.
	const imgs = {
		Bakkespurt: '/point-icons/bs.png',
		Parkering: '/point-icons/p.png',
		Stævneplads: '/point-icons/sp.png',
		Væskepost: '/point-icons/vp.png',
		Start: '/point-icons/s.png',
		Mål: '/point-icons/m.png',
	} as Record<string, string>;

	onMount(() => {
		if (mapObj) mapObj.style.aspectRatio = `${width} / ${height}`;

		// Initiate map with settings and layers.
		map = new maplibregl.Map({
			style,
			container: 'map',
			maxBounds: bounds,
			dragRotate: false, // Disable pitch / rotate with right click.
		});

		// Disable touch rotation and pitch
		map.touchZoomRotate.disableRotation();
		map.touchPitch.disable();

		// Set min zoom when map loads to avoid problem with zoom responsibility if zoomed the wrong way.
		// Also loads icon images for the points.
		map.on('load', function () {
			if (map) {
				map.setMinZoom(map.getZoom());
				for (const imgName in imgs) {
					map.loadImage(imgs[imgName], (err, img) => {
						if (err) console.log('POINT IMAGE LOADING ERROR', err);
						
						if (map) map.addImage(imgName, img ?? new HTMLImageElement());
					});
				}
			}
		});
	});
</script>

<svelte:head>
	<link href="https://unpkg.com/maplibre-gl@latest/dist/maplibre-gl.css" rel="stylesheet" />
</svelte:head>

<div id="map" class:fullscreen bind:this={mapObj}></div>

<style lang="scss">
	#map.fullscreen {
		position: absolute;
		height: calc(100vh - 2.2rem);
		width: 100vw;
		top: 2.2rem;
		left: 0;
	}
</style>
