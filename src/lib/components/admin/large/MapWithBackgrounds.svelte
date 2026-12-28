<!-- A map where the user can choose which of the website's maps to see. Used in popups for editing things on a map. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayerSpecification, SourceSpecification } from 'maplibre-gl';
	import type { MapLayer } from '#lib/types/maps.js';

	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';
	import { getMapSource } from '#lib/functions/maps/getMapSource.ts';
	import { registerPmtiles } from '#lib/functions/maps/pmtilesProtocol.ts';
	import type { Bounds } from '#lib/functions/maps/tileGrid.ts';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';

	interface Props {
		map?: maplibregl.Map; // Set when the map has loaded
		initialBounds?: Bounds;
		maxInitialZoom?: number;
		sources?: Record<string, SourceSpecification>;
		layers?: LayerSpecification[]; // Shown on top of the background
		children?: Snippet; // Fields next to the selection of background
	}

	// Geel Skov, where the race is held.
	const DEFAULT_BOUNDS: Bounds = [12.478, 55.799, 12.527, 55.811];

	let {
		map = $bindable(),
		initialBounds = DEFAULT_BOUNDS,
		maxInitialZoom = 22,
		sources = {},
		layers = [],
		children
	}: Props = $props();

	let container: HTMLElement;
	let backgrounds: MapLayer[] = $state.raw([]);
	let selected = $state(0);
	let failed = $state(false);

	$effect(() => {
		const background = backgrounds[selected];
		if (!map || !background) return;

		if (map.getLayer('background-map')) map.removeLayer('background-map');
		if (map.getSource('background-map')) map.removeSource('background-map');
		map.addSource('background-map', getMapSource(background));
		map.addLayer({ id: 'background-map', type: 'raster', source: 'background-map' }, layers[0]?.id);
	});

	onMount(() => {
		getOrderedDocuments<MapLayer>('maps', ['name', 'source', 'tileFile'])
			// New maps have neither tiles nor a file yet.
			.then((maps) => (backgrounds = maps.filter((layer) => getMapSource(layer).tiles[0])))
			.catch((error) => {
				console.error('Could not load the maps:', error);
				failed = true;
			});

		maplibregl.setWorkerUrl(maplibreWorkerUrl);
		registerPmtiles();

		const newMap = new maplibregl.Map({
			container,
			bounds: [...initialBounds] as Bounds,
			fitBoundsOptions: { padding: 50, maxZoom: maxInitialZoom },
			attributionControl: false,
			dragRotate: false,
			style: {
				version: 8,
				sources: { ...sources },
				layers: [{ id: 'white', type: 'background', paint: { 'background-color': '#fff' } }, ...layers]
			}
		});
		newMap.touchZoomRotate.disableRotation();
		newMap.touchPitch.disable();
		newMap.on('load', () => (map = newMap));

		return () => newMap.remove();
	});
</script>

<div class="fields">
	<SelectField
		label="Baggrundskort"
		bind:value={selected}
		options={backgrounds.map(({ name }, i) => ({ value: i, label: name }))}
	/>
	{@render children?.()}
</div>

{#if failed}
	<p class="error" role="alert">Baggrundskortene kunne ikke hentes. Luk vinduet, og prøv igen.</p>
{/if}

<div class="map" bind:this={container}></div>

<style lang="scss">
	.fields {
		display: flex;
		flex-flow: row wrap;
		gap: 1rem 2rem;

		// Let the fields become narrower on phones.
		> :global(label) {
			min-width: 0;
			max-width: 100%;
		}
		:global(input) {
			max-width: 100%;
			box-sizing: border-box;
		}
	}

	.map {
		height: 32rem;
		max-height: 55vh;
		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
	}

	.error {
		margin: 0;
		color: #c00000;
	}

	@media only screen and (max-width: 767px) {
		.fields > :global(label) {
			width: 100%;
		}
	}
</style>
