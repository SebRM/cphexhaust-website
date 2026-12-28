<script lang="ts">
	import { getAxisTicks } from './getAxisTicks.ts';

	// The chart is drawn at its actual size in pixels, so the text is readable on all screens.
	let width = $state(0);
	let height = $state(0);

	// Define constants.
	const AOY = 30; // Axis offset Y
	const AOX = 45; // Axis offset X
	const AED = 5; // Axis end distance
	const AAS = 6; // Axis arrow size
	const EDGE = 10; // The mouse has to be this far inside the chart to select a point
	const DRAG_THRESHOLD = 5; // How far a finger must move before it counts as dragging

	// Computed constants.
	const CAH = $derived(Math.max(height - AED - AOY, 0)); // Chart area height
	const CAW = $derived(Math.max(width - AOX - AED - 3 * AAS, 0)); // Chart area width

	interface Props {
		dataTrack: {
			type: 'Feature';
			properties: unknown;
			geometry: {
				type: 'LineString';
				coordinates: [number, number, number, number][];
			};
		};
		closestCoordinate: [number, number, number, number] | undefined;
	}

	let { dataTrack, closestCoordinate = $bindable() }: Props = $props();

	// With a mouse, the point follows the cursor until a click makes it stay.
	// With a finger or pen, the point is moved by tapping or dragging sideways and always stays.
	let sticky = false;
	let touchStart: { x: number; y: number } | undefined;
	let dragging = false;
	let lastPointerType = 'mouse';

	const getPosition = (event: MouseEvent) => {
		const rect = (event.currentTarget as SVGElement).getBoundingClientRect();
		return { x: event.clientX - rect.left, y: event.clientY - rect.top };
	};

	const selectPointAt = (x: number) => {
		const { coordinates } = dataTrack.geometry;
		const index = Math.round(((x - AOX) / CAW) * coordinates.length - 1);
		closestCoordinate = coordinates[Math.min(Math.max(index, 0), coordinates.length - 1)];
	};

	const handlePointerDown = (event: PointerEvent) => {
		lastPointerType = event.pointerType;
		dragging = false;
		touchStart = event.pointerType === 'mouse' ? undefined : getPosition(event);
	};

	const handlePointerMove = (event: PointerEvent) => {
		const { x, y } = getPosition(event);

		if (event.pointerType === 'mouse') {
			if (sticky) return;
			const inside = x >= EDGE && x <= width - EDGE && y >= EDGE && y <= height - EDGE;
			if (inside) selectPointAt(x);
			else closestCoordinate = undefined;
		} else if (touchStart) {
			// Swiping up or down scrolls the page (see touch-action), and shouldn't move the point.
			const movedX = Math.abs(x - touchStart.x);
			if (movedX > DRAG_THRESHOLD && movedX > Math.abs(y - touchStart.y)) dragging = true;
			if (dragging) selectPointAt(x);
		}
	};

	const handlePointerEnd = () => {
		touchStart = undefined;
		dragging = false;
	};

	const handlePointerLeave = (event: PointerEvent) => {
		if (event.pointerType === 'mouse' && !sticky) closestCoordinate = undefined;
	};

	const handleClick = (event: MouseEvent) => {
		if (lastPointerType === 'mouse') sticky = !sticky && closestCoordinate !== undefined;
		else selectPointAt(getPosition(event).x);
	};

	// The point can also be removed from outside the chart.
	$effect(() => {
		if (!closestCoordinate) sticky = false;
	});

	$effect(() => {
		dataTrack;

		sticky = false;
		closestCoordinate = undefined;
	});

	const length = $derived(dataTrack.geometry.coordinates.length);
	const distance = $derived(dataTrack.geometry.coordinates[length - 1][3]);

	const { maxElevation, minElevation } = $derived.by(() => {
		let maxElevation = 0;
		let minElevation = Infinity;

		for (const c of dataTrack.geometry.coordinates) {
			if (c[2] > maxElevation) maxElevation = c[2];
			if (c[2] < minElevation) minElevation = c[2];
		}

		return {
			maxElevation,
			minElevation
		};
	});

	const d = $derived.by(() => {
		const graph = dataTrack.geometry.coordinates.map((c) => `${AOX + (c[3] / distance) * CAW} ${getY(c[2])}`);

		return `M ${AOX} ${height - AOY} L ` + graph.join(' L ') + ` L ${CAW + AOX} ${height - AOY}`;
	});

	// The altitudes at the bottom and top of the chart. There is space below the lowest point (20 % of the height), so it
	// doesn't look like a gap in the terrain, and above the highest (10 %).
	const elevationRange = $derived(maxElevation - minElevation || 1);
	const bottomElevation = $derived(minElevation - (0.2 / 0.7) * elevationRange);
	const topElevation = $derived(maxElevation + (0.1 / 0.7) * elevationRange);

	const getY = (elevation: number) =>
		AED + CAH * (1 - (elevation - bottomElevation) / (topElevation - bottomElevation));

	// Whole kilometres. A route that is a few metres short of e.g. 12 km still gets that label.
	const xMarkers = $derived(
		getAxisTicks(0, distance / 1000 + 0.05, Math.floor(CAW / 48) + 1).map((km) => ({
			x: AOX + CAW * ((km * 1000) / distance),
			label: km
		}))
	);

	// Whole metres above sea level. Only negative if the route itself goes below sea level.
	const yMarkers = $derived(
		getAxisTicks(
			minElevation < 0 ? bottomElevation : Math.max(bottomElevation, 0),
			topElevation,
			Math.min(Math.floor(CAH / 28), 6)
		).map((elevation) => ({
			y: getY(elevation),
			label: elevation
		}))
	);
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<div class="chart" bind:clientWidth={width} bind:clientHeight={height}>
	<svg
		onpointerdown={handlePointerDown}
		onpointermove={handlePointerMove}
		onpointerup={handlePointerEnd}
		onpointercancel={handlePointerEnd}
		onpointerleave={handlePointerLeave}
		onclick={handleClick}
		viewBox="0 0 {width} {height}"
	>
		<!-- Horizontal lines at the labelled altitudes, behind the graph -->
		{#each yMarkers as m}
			<line class="gridline" x1={AOX} x2={width - AED - AAS} y1={m.y} y2={m.y} />
		{/each}

		<!-- Draw the actual line graph -->
		<path class="graph" {d} />

		<!-- Draw the horizontal line on chart -->
		{#if closestCoordinate}
			<line
				class="hline"
				x1={AOX + (closestCoordinate[3] / distance) * CAW}
				x2={AOX + (closestCoordinate[3] / distance) * CAW}
				y1={AED}
				y2={height - AOY}
			/>

			<circle class="point" cx={AOX + (closestCoordinate[3] / distance) * CAW} cy={getY(closestCoordinate[2])} r="5" />
		{/if}

		<!-- The axes-->
		<line class="axis" x1={AOX} x2={AOX} y1={AED + AAS} y2={height - AOY} />
		<line class="axis" x1={AOX} x2={width - AED - AAS} y1={height - AOY} y2={height - AOY} />

		<!-- Arrows at the end of the axes -->
		<path class="axis" d="M {AOX - AAS} {AED + AAS} l {AAS} -{AAS} l {AAS} {AAS}" />
		<path class="axis" d="M {width - AED - AAS} {height - AOY - AAS} l {AAS} {AAS} l -{AAS} {AAS}" />

		<!-- Axis markers -->
		{#each xMarkers as m}
			<path class="marker" d="M {m.x} {height - AOY} v 5" />
			<text x={m.x} y={height - 9} text-anchor="middle">{m.label} km</text>
		{/each}
		{#each yMarkers as m}
			<path class="marker" d="M {AOX} {m.y} h -5" />
			<text x={AOX - 7} y={m.y + 4} text-anchor="end">{m.label} m</text>
		{/each}
	</svg>
</div>

<style lang="scss">
	.chart {
		height: clamp(200px, 40vw, 400px);
	}

	svg {
		display: block;
		width: 100%;
		height: 100%;

		/* Dragging sideways moves the point, while swiping up and down still scrolls the page. */
		touch-action: pan-y;
		user-select: none;
		-webkit-user-select: none;

		line.axis {
			stroke-width: 2;
			stroke: black;
			stroke-linecap: round;
		}

		path.graph {
			fill: var(--theme-dark);
			stroke-width: 2;
			stroke: none;
			stroke-linecap: round;
		}

		.gridline {
			stroke-width: 1;
			stroke: lightgray;
		}

		.hline {
			stroke-width: 2;
			stroke: var(--theme-contrast);
		}

		.point {
			fill: var(--theme-contrast);
		}

		.marker {
			stroke-width: 2;
			stroke: black;
		}

		text {
			font-size: 0.9rem;
		}
	}
</style>
