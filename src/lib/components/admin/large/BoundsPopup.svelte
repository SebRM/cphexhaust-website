<!-- Lets the user edit an area by dragging a rectangle on a map. -->
<script lang="ts">
	import type { LayerSpecification, SourceSpecification } from 'maplibre-gl';
	import * as maplibregl from 'maplibre-gl';
	import {
		boundsHandles,
		dragHandle,
		formatBoundsSize,
		getHandlePosition,
		type BoundsHandle
	} from '#lib/functions/maps/bounds.ts';
	import { isValidBounds, type Bounds } from '#lib/functions/maps/tileGrid.ts';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import MapWithBackgrounds from './MapWithBackgrounds.svelte';

	interface Props {
		bounds?: Bounds;
		close: () => void;
	}

	let { bounds = $bindable(), close }: Props = $props();

	let map: maplibregl.Map | undefined = $state.raw();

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

	// svelte-ignore state_referenced_locally
	const initialBounds = isValidBounds(bounds) ? bounds : undefined;

	const sources: Record<string, SourceSpecification> = {
		bounds: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } }
	};
	const layers: LayerSpecification[] = [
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
	];
</script>

<Popup {close}>
	<Subtitle>Vælg område</Subtitle>

	<div class="content">
		<MapWithBackgrounds bind:map {initialBounds} {sources} {layers}>
			<TextField label="Vest, syd, øst, nord" bind:value={() => text, setText} double />
		</MapWithBackgrounds>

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

	// The element is larger than what is visible, so it is easy to hit with a finger.
	.content :global(.bounds-handle) {
		width: 2rem;
		height: 2rem;
		display: flex;
		justify-content: center;
		align-items: center;
	}

	.content :global(.bounds-handle .dot) {
		box-sizing: border-box;
		width: 0.875rem;
		height: 0.875rem;
		border: 2px solid var(--theme-contrast);
		border-radius: 50%;
		background: white;
	}

	.content :global(.bounds-handle .middle) {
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
	}
</style>
