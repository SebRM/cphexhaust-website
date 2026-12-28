<!-- Lets the user edit an area by dragging a rectangle on a map. -->
<script lang="ts">
	import type { MapLayer } from '#lib/types/maps.js';

	import { onMount } from 'svelte';
	import * as maplibregl from 'maplibre-gl';
	import 'maplibre-gl/dist/maplibre-gl.css';
	import maplibreWorkerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url';
	import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';
	import {
		boundsHandles,
		dragHandle,
		formatBoundsSize,
		getHandlePosition,
		type BoundsHandle
	} from '#lib/functions/maps/bounds.ts';
	import { getMapSource } from '#lib/functions/maps/getMapSource.ts';
	import { registerPmtiles } from '#lib/functions/maps/pmtilesProtocol.ts';
	import { isValidBounds, type Bounds } from '#lib/functions/maps/tileGrid.ts';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';

	interface Props {
		bounds?: Bounds;
		close: () => void;
	}

	let { bounds = $bindable(), close }: Props = $props();

	// Shown when no area has been chosen yet: Geel Skov, where the race is held.
	const DEFAULT_VIEW: Bounds = [12.478, 55.799, 12.527, 55.811];

	let container: HTMLElement;
	let map: maplibregl.Map | undefined = $state.raw();

	let backgrounds: MapLayer[] = $state.raw([]);
	let selected = $state(0);
	let failed = $state(false);

	const toText = (value: Bounds | undefined) => value?.join(', ') ?? '';

	// The coordinates being typed, which are only used when they are valid.
	// svelte-ignore state_referenced_locally
	let text = $state(toText(bounds));

	const setBounds = (value: Bounds) => {
		bounds = value;
		text = toText(value);
	};

	const setText = (value: string | undefined = '') => {
		text = value;
		const parsed = value.split(',').map((part) => (part.trim() ? Number(part) : NaN));
		if (!isValidBounds(parsed)) return;
		bounds = parsed;
		map?.fitBounds(parsed, { padding: 50, animate: false });
	};

	// Places a rectangle in the middle of what the map shows.
	const insert = () => {
		if (!map) return;
		const [[west, south], [east, north]] = map.getBounds().toArray();
		const [width, height] = [east - west, north - south];
		const corner = dragHandle([west, south, east, north], { x: -1, y: -1 }, west + width / 4, south + height / 4);
		setBounds(dragHandle(corner, { x: 1, y: 1 }, east - width / 4, north - height / 4));
	};

	const getCursor = ({ x, y }: BoundsHandle) => {
		if (!x && !y) return 'move';
		if (!y) return 'ew-resize';
		if (!x) return 'ns-resize';
		return x === y ? 'nesw-resize' : 'nwse-resize';
	};

	const markers = boundsHandles.map((handle) => {
		const element = document.createElement('div');
		const isMiddle = !handle.x && !handle.y;
		element.className = 'bounds-handle';
		element.style.cursor = getCursor(handle);
		element.innerHTML = isMiddle
			? '<span class="middle material-icons-round">open_with</span>'
			: '<span class="dot"></span>';

		const marker = new maplibregl.Marker({ element, draggable: true });
		marker.on('drag', () => {
			if (!isValidBounds(bounds)) return;
			const { lng, lat } = marker.getLngLat();
			setBounds(dragHandle(bounds, handle, lng, lat));
			// Also when the bounds are unchanged, as the marker could otherwise leave the rectangle.
			marker.setLngLat(getHandlePosition(bounds, handle));
		});
		return { handle, marker };
	});

	// Show the rectangle, and make everything outside it darker.
	$effect(() => {
		if (!map) return;
		if (!isValidBounds(bounds)) return;

		const [west, south, east, north] = bounds;
		const rectangle = (west: number, south: number, east: number, north: number) => [
			[west, south],
			[east, south],
			[east, north],
			[west, north],
			[west, south]
		];
		// Four rectangles around the area. A single polygon with a hole is drawn wrong, since it covers the whole world.
		const outside = [
			rectangle(-180, -85, 180, south),
			rectangle(-180, north, 180, 85),
			rectangle(-180, south, west, north),
			rectangle(east, south, 180, north)
		];
		map.getSource<maplibregl.GeoJSONSource>('bounds')?.setData({
			type: 'FeatureCollection',
			features: [
				...outside.map((coordinates) => ({
					type: 'Feature' as const,
					properties: {},
					geometry: { type: 'Polygon' as const, coordinates: [coordinates] }
				})),
				{
					type: 'Feature',
					properties: {},
					geometry: { type: 'LineString', coordinates: rectangle(west, south, east, north) }
				}
			]
		});
		for (const { handle, marker } of markers) {
			marker.setLngLat(getHandlePosition(bounds, handle));
			// Adding a marker again would interrupt the dragging of it.
			if (!marker.getElement().isConnected) marker.addTo(map);
		}
	});

	$effect(() => {
		const background = backgrounds[selected];
		if (!map || !background) return;

		if (map.getLayer('background-map')) map.removeLayer('background-map');
		if (map.getSource('background-map')) map.removeSource('background-map');
		map.addSource('background-map', getMapSource(background));
		map.addLayer({ id: 'background-map', type: 'raster', source: 'background-map' }, 'outside');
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
			bounds: isValidBounds(bounds) ? ([...bounds] as Bounds) : DEFAULT_VIEW,
			fitBoundsOptions: { padding: 50 },
			attributionControl: false,
			dragRotate: false,
			style: {
				version: 8,
				sources: { bounds: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } },
				layers: [
					{ id: 'white', type: 'background', paint: { 'background-color': '#fff' } },
					{
						id: 'outside',
						type: 'fill',
						source: 'bounds',
						filter: ['==', ['geometry-type'], 'Polygon'],
						paint: { 'fill-color': '#002448', 'fill-opacity': 0.4, 'fill-antialias': false }
					},
					{
						id: 'edge',
						type: 'line',
						source: 'bounds',
						filter: ['==', ['geometry-type'], 'LineString'],
						paint: { 'line-color': '#ff6600', 'line-width': 2 }
					}
				]
			}
		});
		newMap.touchZoomRotate.disableRotation();
		newMap.touchPitch.disable();
		newMap.on('load', () => (map = newMap));

		return () => newMap.remove();
	});
</script>

<Popup {close}>
	<Subtitle>Vælg område</Subtitle>

	<div class="content">
		<div class="fields">
			<SelectField
				label="Baggrundskort"
				bind:value={selected}
				options={backgrounds.map(({ name }, i) => ({ value: i, label: name }))}
			/>
			<TextField label="Vest, syd, øst, nord" bind:value={() => text, setText} double />
		</div>

		{#if failed}
			<p class="error" role="alert">Baggrundskortene kunne ikke hentes. Luk vinduet, og prøv igen.</p>
		{/if}

		<div class="map" bind:this={container}></div>

		{#if isValidBounds(bounds)}
			<p>
				<b>{formatBoundsSize(bounds)}</b> &nbsp; Træk i hjørner og sider for at ændre størrelsen, eller i midten for at flytte
				området.
			</p>
		{:else}
			<Button buttonColor="var(--theme-contrast)" textColor="var(--theme-contrast)" onclick={insert} disabled={!map}>
				Indsæt område
			</Button>
		{/if}
	</div>
</Popup>

<style lang="scss">
	.content {
		display: flex;
		flex-flow: column nowrap;
		gap: 1rem;
		width: min(60rem, calc(100vw - 6rem)); // The popup has 2rem of padding and 1rem of space around it.
		margin-top: 1rem;

		p {
			margin: 0;
		}

		> :global(button) {
			align-self: start;
		}
	}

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
		color: #c00000;
	}

	// The element is larger than what is visible, so it is easy to hit with a finger.
	.map :global(.bounds-handle) {
		width: 2rem;
		height: 2rem;
		display: flex;
		justify-content: center;
		align-items: center;
	}

	.map :global(.bounds-handle .dot) {
		box-sizing: border-box;
		width: 0.875rem;
		height: 0.875rem;
		border: 2px solid var(--theme-contrast);
		border-radius: 50%;
		background: white;
	}

	.map :global(.bounds-handle .middle) {
		padding: 0.25rem;
		border-radius: 50%;
		background: var(--theme-contrast);
		color: white;
		font-size: 1.25rem;
		line-height: 1;
	}

	@media only screen and (max-width: 767px) {
		.content {
			width: calc(100vw - 4rem); // The popup has 1rem of padding and 1rem of space around it.
		}

		.fields > :global(label) {
			width: 100%;
		}
	}
</style>
