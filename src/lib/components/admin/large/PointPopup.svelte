<!-- Lets the user place a point by dragging it on a map. -->
<script lang="ts">
	import * as maplibregl from 'maplibre-gl';
	import {
		formatPosition,
		isValidPosition,
		parsePosition,
		roundPosition,
		type Position
	} from '#lib/functions/maps/position.ts';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import MapWithBackgrounds from './MapWithBackgrounds.svelte';

	interface Props {
		coordinates?: number[];
		icon?: string; // Address of the image that the point is shown with
		close: () => void;
	}

	let { coordinates = $bindable(), icon, close }: Props = $props();

	let map: maplibregl.Map | undefined = $state.raw();

	// svelte-ignore state_referenced_locally
	const initial = $state.snapshot(coordinates);

	// The coordinates being typed, which are only used when they are valid.
	let text = $state(isValidPosition(initial) ? formatPosition(initial) : '');

	const setPosition = (position: Position) => {
		coordinates = roundPosition(position);
		text = formatPosition(coordinates as Position);
	};

	const setText = (value: string | undefined = '') => {
		text = value;
		const parsed = parsePosition(value);
		if (!parsed) return;
		coordinates = parsed;
		map?.jumpTo({ center: parsed });
	};

	const element = document.createElement('div');
	element.className = 'point-marker';
	const marker = new maplibregl.Marker({ element, draggable: true });
	marker.on('drag', () => setPosition(marker.getLngLat().toArray()));

	$effect(() => {
		element.innerHTML = icon ? '<img alt="" />' : '<span class="material-icons-round">place</span>';
		if (icon) element.querySelector('img')!.src = icon;
	});

	$effect(() => {
		if (!map || !isValidPosition(coordinates)) return;
		marker.setLngLat([coordinates[0], coordinates[1]]);
		// Adding a marker again would interrupt the dragging of it.
		if (!element.isConnected) marker.addTo(map);
	});
</script>

<Popup {close}>
	<Subtitle>Vælg placering</Subtitle>

	<div class="content">
		<MapWithBackgrounds
			bind:map
			initialBounds={isValidPosition(initial) ? [initial[0], initial[1], initial[0], initial[1]] : undefined}
			maxInitialZoom={15}
		>
			<TextField label="Breddegrad, længdegrad" bind:value={() => text, setText} double />
		</MapWithBackgrounds>

		{#if isValidPosition(coordinates)}
			<p>Træk i punktet for at flytte det.</p>
		{:else}
			<Button
				buttonColor="var(--theme-contrast)"
				textColor="var(--theme-contrast)"
				onclick={() => map && setPosition(map.getCenter().toArray())}
				disabled={!map}
			>
				Indsæt punkt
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
	.content :global(.point-marker) {
		width: 2.75rem;
		height: 2.75rem;
		display: flex;
		justify-content: center;
		align-items: center;
		cursor: move;
	}

	.content :global(.point-marker img) {
		width: 1.75rem;
		pointer-events: none; // Otherwise the browser drags the image instead
	}

	.content :global(.point-marker .material-icons-round) {
		color: var(--theme-contrast);
		font-size: 2.25rem;
	}

	@media only screen and (max-width: 767px) {
		.content {
			width: calc(100vw - 4rem); // The popup has 1rem of padding and 1rem of space around it.
		}
	}
</style>
