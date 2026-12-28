<script lang="ts">
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl'; // v6 is ESM-only with no default export
	import 'maplibre-gl/dist/maplibre-gl.css';
	// v6 can't locate its web worker inside a Vite bundle, so let Vite bundle it and pass the URL explicitly.
	import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import type { GeoJSONFeature, Map, StyleSpecification, SourceSpecification } from 'maplibre-gl';
	import type { Feature, LineString, Point } from 'geojson';
	import { registerPmtiles } from '#lib/functions/maps/pmtilesProtocol.ts';
	import { getAspectRatio } from './helpers.ts';
	import { getDirectionArrows, MIN_ARROW_ZOOM } from './getDirectionArrows.ts';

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

	// Calculated separately, so it isn't repeated when another map layer is selected.
	let arrows = $derived(
		getDirectionArrows(displayTrack.geometry.type === 'LineString' ? displayTrack.geometry.coordinates : [])
	);

	let style: StyleSpecification = $derived({
		version: 8,
		sources: {
			mapSource,
			course: {
				type: 'geojson',
				data: displayTrack
			},
			arrows: {
				type: 'geojson',
				data: { type: 'FeatureCollection', features: arrows }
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
			// A white edge on each side makes the route stand out. It has a gap in the middle, so the map can be seen
			// through the route.
			{
				type: 'line',
				id: 'courseEdge',
				source: 'course',
				layout: { 'line-join': 'round', 'line-cap': 'round' },
				paint: {
					'line-color': '#fff',
					'line-gap-width': ['interpolate', ['linear'], ['zoom'], 12.4, 3, 13.8, 5, 16, 7],
					'line-width': ['interpolate', ['linear'], ['zoom'], 12.4, 1, 13.8, 1.5],
					'line-opacity': 0.8
				}
			},
			{
				type: 'line',
				id: 'course',
				source: 'course',
				layout: { 'line-join': 'round', 'line-cap': 'round' },
				paint: {
					'line-color': '#ff0000',
					'line-width': ['interpolate', ['linear'], ['zoom'], 12.4, 3, 13.8, 5, 16, 7],
					'line-opacity': 0.7
				}
			},
			// Symbols in later layers are placed first, so arrows are hidden where they would touch a point.
			{
				type: 'symbol',
				id: 'arrows',
				source: 'arrows',
				minzoom: MIN_ARROW_ZOOM,
				filter: ['<=', ['get', 'minZoom'], ['zoom']],
				layout: {
					'icon-image': ['case', ['get', 'bothWays'], 'arrow-pair', 'arrow'],
					'icon-size': ['interpolate', ['linear'], ['zoom'], 13, 0.75, 16, 1],
					'icon-rotate': ['get', 'bearing'],
					'icon-rotation-alignment': 'map',
					'icon-allow-overlap': false,
					'icon-padding': 2
				}
			},
			{
				type: 'symbol',
				id: 'points',
				source: 'points',
				layout: {
					'icon-image': ['get', 'type'],
					// The whole area is shown at about zoom 12.4 on a phone and 13.8 on a computer.
					'icon-size': ['interpolate', ['linear'], ['zoom'], 12.4, 0.125, 13.8, 0.17, 15.5, 0.2],
					'icon-allow-overlap': true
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
				el.style.backgroundColor = 'var(--theme-contrast)';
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

	// Show the whole area again when fullscreen is closed, because a tall screen has to zoom in to be filled.
	let wasFullscreen = false;
	$effect(() => {
		if (map && wasFullscreen && !fullscreen) {
			map.resize();
			map.fitBounds(bounds, { animate: false });
		}
		wasFullscreen = fullscreen;
	});

	// The label with the names of the points that the mouse is over or that were tapped.
	const TAP_RADIUS = 14; // How far a tap can be from the edge of a point, in pixels
	const label = new maplibregl.Popup({
		className: 'point-label',
		closeButton: false,
		closeOnClick: false,
		focusAfterOpen: false,
		maxWidth: 'none',
		offset: 12
	});

	// Finds the points directly at the position, or else the nearest one within the radius.
	const findPoints = (map: Map, { x, y }: { x: number; y: number }, radius: number) => {
		if (!map.getLayer('points')) return [];

		const direct = map.queryRenderedFeatures([x, y], { layers: ['points'] });
		if (direct.length || !radius) return direct;

		const getDistance = ({ geometry }: GeoJSONFeature) => {
			const position = map.project((geometry as Point).coordinates as [number, number]);
			return Math.hypot(position.x - x, position.y - y);
		};
		return map
			.queryRenderedFeatures(
				[
					[x - radius, y - radius],
					[x + radius, y + radius]
				],
				{ layers: ['points'] }
			)
			.sort((a, b) => getDistance(a) - getDistance(b))
			.slice(0, 1);
	};

	const updateLabel = (map: Map, position: { x: number; y: number }, radius: number) => {
		const features = findPoints(map, position, radius);

		map.getCanvas().style.cursor = features.length ? 'pointer' : '';
		if (!features.length) return label.remove();

		// Points can be on top of each other, so there may be several names.
		const names = new Set(features.map(({ properties }) => properties.displayName || properties.name));
		label
			.setLngLat((features[0].geometry as Point).coordinates as [number, number])
			.setText([...names].join('\n'))
			.addTo(map);
	};

	// The points can be different on another route.
	$effect(() => {
		displayTrack;
		label.remove();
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

	// Draws an arrow that points up, or a pair that points up and down. The image is larger than it is shown, so it is
	// sharp on all screens.
	const ARROW_PIXEL_RATIO = 4;
	const createArrowImage = (pair: boolean) => {
		const width = 18;
		const height = pair ? 38 : 18;

		const canvas = document.createElement('canvas');
		canvas.width = width * ARROW_PIXEL_RATIO;
		canvas.height = height * ARROW_PIXEL_RATIO;
		const context = canvas.getContext('2d')!;
		context.scale(ARROW_PIXEL_RATIO, ARROW_PIXEL_RATIO);

		const arrow = new Path2D('M 9 2.5 L 15 14.5 L 9 11.5 L 3 14.5 Z');
		const shape = new Path2D(arrow);
		if (pair) shape.addPath(arrow, new DOMMatrix([1, 0, 0, -1, 0, height])); // Mirrored vertically

		context.lineJoin = 'round';
		context.lineWidth = 3;
		context.strokeStyle = '#fff';
		context.stroke(shape);
		context.fillStyle = '#c00000';
		context.fill(shape);
		return context.getImageData(0, 0, canvas.width, canvas.height);
	};

	onMount(() => {
		maplibregl.setWorkerUrl(maplibreWorkerUrl);
		registerPmtiles();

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
			const options = { pixelRatio: ARROW_PIXEL_RATIO };
			if (!newMap.hasImage('arrow')) newMap.addImage('arrow', createArrowImage(false), options);
			if (!newMap.hasImage('arrow-pair')) newMap.addImage('arrow-pair', createArrowImage(true), options);

			for (const { name, loading } of loadingImages) {
				loading
					.then(({ data }) => {
						if (!newMap.hasImage(name)) newMap.addImage(name, data);
					})
					.catch((error) => console.error(`Could not load the icon for ${name}:`, error));
			}
		});

		newMap.on('mousemove', ({ point }) => updateLabel(newMap, point, 0));
		newMap.on('mouseout', () => label.remove());
		newMap.on('click', ({ point }) => updateLabel(newMap, point, TAP_RADIUS));

		map = newMap;
	});
</script>

<!-- Maplibre adds the maplibregl-map class itself, but Svelte would remove it when fullscreen changes if it wasn't here. -->
<div id="map" class={['maplibregl-map', { fullscreen }]} style:aspect-ratio={fullscreen ? 'auto' : aspectRatio}></div>

<style lang="scss">
	/* Takes up the space that the other elements leave. MapLibre follows the size by itself. */
	#map.fullscreen {
		flex: 1;
		min-height: 0;
	}

	:global(.point-label) {
		pointer-events: none; /* Otherwise the label could get between the mouse and the point */

		:global(.maplibregl-popup-content) {
			padding: 0.25rem 0.5rem;
			border-radius: 0.3rem;
			box-shadow: 0 0 0.5rem rgba(0, 0, 0, 0.3);
			color: black;
			font-size: 0.9rem;
			line-height: 1.3;
			white-space: pre; /* One name per line */
		}
	}
</style>
