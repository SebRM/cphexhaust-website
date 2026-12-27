<script lang="ts">
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl'; // v6 is ESM-only with no default export
	import 'maplibre-gl/dist/maplibre-gl.css';
	// v6 can't locate its web worker inside a Vite bundle, so let Vite bundle it and pass the URL explicitly.
	import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import type { GeoJSONFeature, Map, StyleSpecification, SourceSpecification } from 'maplibre-gl';
	import type { Feature, LineString, Point } from 'geojson';
	import { getAspectRatio } from './helpers';

	interface Props {
		displayTrack: Feature<LineString>; // LineString
		points: Feature<Point>[];
		selectedPoint: [number, number, number, number] | undefined;
		mapSource: SourceSpecification;
		bounds: [number, number, number, number]; // West, south, east, north (Decimal degrees)
		fullscreen: boolean;
	}

	let { displayTrack, points, selectedPoint, mapSource, bounds, fullscreen }: Props = $props();

	let map: Map | undefined = $state();

	// The aspect ratio to determine the size of the containing html element
	let aspectRatio = $derived(getAspectRatio(bounds));

	let style: StyleSpecification = $derived({
		version: 8,
		glyphs: 'https://demotiles.maplibre.org/font/{fontstack}/{range}.pbf',
		sources: {
			mapSource,
			course: {
				type: 'geojson',
				data: displayTrack
			},
			points: {
				type: 'geojson',
				data: {
					type: 'FeatureCollection',
					features: [
						...points,
						{
							type: 'Feature',
							properties: {
								name: 'Start',
								type: 'Start'
							},
							geometry: {
								coordinates: (displayTrack.geometry.type === 'LineString' ? displayTrack.geometry.coordinates : [])[0],
								type: 'Point'
							}
						},
						{
							type: 'Feature',
							properties: {
								name: 'Mål',
								type: 'Mål'
							},
							geometry: {
								coordinates: (displayTrack.geometry.type === 'LineString' ? displayTrack.geometry.coordinates : [])[
									(displayTrack.geometry.type === 'LineString' ? displayTrack.geometry.coordinates.length : 0) - 1
								], // this shit is hacked together to get rid of a typescript error. Just gets last coords in the linestring
								type: 'Point'
							}
						}
					]
				}
			}
		},
		layers: [
			{
				type: 'background',
				id: 'background',
				paint: {
					'background-color': '#fff'
				}
			},
			{
				type: 'raster',
				id: 'mapSource',
				source: 'mapSource'
			},
			{
				type: 'line',
				id: 'course',
				source: 'course',
				paint: {
					'line-color': '#ff0000',
					'line-width': 6,
					'line-opacity': 0.6
				}
			},
			{
				type: 'symbol',
				id: 'points',
				source: 'points',
				layout: {
					'icon-image': ['get', 'type'],
					'icon-size': 0.18,
					'icon-allow-overlap': true,
					'text-field': [
						'case',
						['==', ['get', 'displayName'], ''],
						['get', 'name'],
						['coalesce', ['get', 'displayName'], ['get', 'name']]
					], // displayName ?? name
					'text-anchor': 'bottom',
					'text-offset': [0, -1],
					'text-allow-overlap': true
				},
				paint: {
					'text-halo-color': '#fff',
					'text-halo-blur': 10,
					'text-halo-width': 100,
					'text-color': '#000',
					'text-opacity': ['interpolate', ['linear'], ['zoom'], 16.5, 0, 17, 1]
				}
			}
		]
	});

	// Whenever style specification (eg. course layer) changes, reset the style of the map to include changes.
	// The map is created with the first style, and setting it again would make the map start over.
	let appliedStyle: StyleSpecification | undefined;
	$effect(() => {
		if (map && style !== appliedStyle) {
			map.setStyle(style);
			appliedStyle = style;
		}
	});

	let selectedPointMarker: maplibregl.Marker | undefined = $state();

	// Reactively listen to changes in the selected point and render them on the map
	$effect(() => {
		if (map && selectedPoint) {
			// If there's an existing marker, move it
			if (selectedPointMarker) {
				selectedPointMarker.addTo(map);
				selectedPointMarker.setLngLat(selectedPoint.slice(0, 2) as [number, number]);
			} else {
				// Make an element as marker.
				const el = document.createElement('div');
				el.style.width = '0.5rem';
				el.style.height = '0.5rem';
				el.style.borderRadius = '50%';
				el.style.backgroundColor = 'var(--theme-light)';
				el.style.border = '2px solid black';
				el.title = `N${Math.round(selectedPoint[1] * 1000_000) / 1000_000}, E${Math.round(selectedPoint[0] * 1000_000) / 1000_000}`;

				// Add the new selected point as a marker on the map
				selectedPointMarker = new maplibregl.Marker({ element: el })
					.setLngLat(selectedPoint.slice(0, 2) as [number, number])
					.addTo(map);
			}
		} else if (map && selectedPointMarker) {
			// If no point is selected and the map and marker are still in scope, remove the marker.
			selectedPointMarker.remove();
		}
	});

	// Define icon images.
	const imgs = {
		Bakkespurt: '/point-icons/bs.png',
		Parkering: '/point-icons/p.png',
		Stævneplads: '/point-icons/sp.png',
		Væskepost: '/point-icons/vp.png',
		Start: '/point-icons/s.png',
		Mål: '/point-icons/m.png'
	} as Record<string, string>;

	onMount(() => {
		maplibregl.setWorkerUrl(maplibreWorkerUrl);

		// Initiate map with settings and layers.
		appliedStyle = style;
		const newMap = new maplibregl.Map({
			style,
			container: 'map',
			attributionControl: false,
			maxBounds: bounds,
			dragRotate: false // Disable pitch / rotate with right click.
		});

		// Disable touch rotation and pitch
		newMap.touchZoomRotate.disableRotation();
		newMap.touchPitch.disable();

		// Set min zoom when map loads to avoid problem with zoom responsibility if zoomed the wrong way.
		newMap.on('load', () => newMap.setMinZoom(newMap.getZoom()));

		// Load all icon images for the points right away, and add them as soon as the style can receive them.
		// A style that is rebuilt from scratch loses its images, so they are added every time a style has loaded.
		const loadingImages = Object.entries(imgs).map(([name, url]) => ({ name, loading: newMap.loadImage(url) }));
		newMap.on('style.load', () => {
			for (const { name, loading } of loadingImages) {
				loading
					.then(({ data }) => {
						if (!newMap.hasImage(name)) newMap.addImage(name, data);
					})
					.catch((error) => console.error(`Could not load the icon for ${name}:`, error));
			}
		});

		map = newMap;
	});
</script>

<!-- Maplibre adds the maplibregl-map class itself, but Svelte would remove it when fullscreen changes if it wasn't here. -->
<div id="map" class={['maplibregl-map', { fullscreen }]} style:aspect-ratio={aspectRatio}></div>

<style lang="scss">
	#map.fullscreen {
		position: absolute;
		height: calc(100vh - 2.2rem);
		width: 100vw;
		top: 2.2rem;
		left: 0;
	}

	:global(body:has(#map.fullscreen)) {
		overflow: hidden;
	}
</style>
