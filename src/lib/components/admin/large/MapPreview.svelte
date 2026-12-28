<script lang="ts">
	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import { registerPmtiles } from '#lib/functions/maps/pmtilesProtocol.ts';
	import type { Source } from '#lib/types/maps.js';

	interface Props {
		source: Source;
	}

	let { source }: Props = $props();

	let container: HTMLElement;
	let map: maplibregl.Map | undefined = $state.raw();
	let opacity = $state(100);

	$effect(() => {
		map?.setPaintProperty('map', 'raster-opacity', opacity / 100);
	});

	onMount(() => {
		maplibregl.setWorkerUrl(maplibreWorkerUrl);
		registerPmtiles();

		// OpenStreetMap is behind the map, so it is easy to see whether it is placed correctly.
		const newMap = new maplibregl.Map({
			container,
			bounds: source.bounds,
			fitBoundsOptions: { padding: 20 },
			dragRotate: false,
			style: {
				version: 8,
				sources: {
					osm: {
						type: 'raster',
						tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
						tileSize: 256,
						maxzoom: 19,
						attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
					},
					map: $state.snapshot(source) as Source
				},
				layers: [
					{ id: 'osm', type: 'raster', source: 'osm' },
					{ id: 'map', type: 'raster', source: 'map' }
				]
			}
		});
		newMap.touchZoomRotate.disableRotation();
		newMap.touchPitch.disable();
		newMap.on('load', () => (map = newMap));

		return () => newMap.remove();
	});
</script>

<div class="preview" bind:this={container}></div>

<label>
	<b>Gennemsigtighed</b>
	<input type="range" min="0" max="100" bind:value={() => 100 - opacity, (value) => (opacity = 100 - value)} />
</label>

<style lang="scss">
	.preview {
		height: 30rem;
		max-height: 80vh;
		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
	}

	label {
		display: flex;
		align-items: center;
		gap: 1rem;
		margin-top: 0.5rem;
	}
</style>
