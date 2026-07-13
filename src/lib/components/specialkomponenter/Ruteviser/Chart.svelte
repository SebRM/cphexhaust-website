<script lang="ts">
	import { run } from 'svelte/legacy';


	// Define constants.
	const HEIGHT = 400; // Viewbox height
	const WIDTH = 1000; // Viewbox width
	const AOY = 20; // Axis offset Y
	const AOX = 30; // Axis offset X
	const AED = 5; // Axis end distance
	const AAS = 6; // Axis arrow size

	// Computed constants.
	const CAH = HEIGHT - AED - AOY; // Chart area height
	const CAW = WIDTH - AOX - AED - 3 * AAS; // Chart area width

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

	let sticky = $state(false);

	let mouseX = 0;
	let mouseY = 0;

	const handleMouseMove = (event: MouseEvent) => {
		if (!sticky) {
			let svgElement = event.currentTarget as SVGElement;
			let rect = svgElement.getBoundingClientRect();

			// Calculate the scaling factors, ensures to work where viewport w < 1000 px.
			let scaleX = rect.width / WIDTH;
			let scaleY = rect.height / HEIGHT;

			// Adjust mouseX using the scaling factor
			mouseX = (event.clientX - rect.left) / scaleX;
			mouseY = (event.clientY - rect.top) / scaleY;
		}

		// Calculate the proportion of the path that corresponds to mouseX
		const proportion = (mouseX - AOX) / CAW;

		// Get the linestring index closest to the point, clamped between index 0 and last index.
		const approximateIndex = Math.min(
			Math.max(Math.round(proportion * dataTrack.geometry.coordinates.length - 1), 0),
			dataTrack.geometry.coordinates.length - 1
		);

		// If outside SVG, the line and point should be hidden. Otherwise save the closest point.
		if (mouseX < 10 || mouseX > 990 || mouseY < 10 || mouseY > 390) {
			closestCoordinate = undefined;
		} else {
			closestCoordinate = dataTrack.geometry.coordinates[approximateIndex];
		}
	};

	const handleMouseClick = () => {
		sticky = !sticky;
	};

	const xMarkerDiffGenerate = (dist: number, div: number) => {
		// divide dist into chunks of roughly div at a multiplum of 500
		return Math.round(dist / div / 500) * 500;
	};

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
		const graph = dataTrack.geometry.coordinates.map((c) => {
			return (
				AOX +
				(c[3] / distance) * CAW +
				" " +
				(AED +
					CAH -
					((c[2] - minElevation) /
						(maxElevation - minElevation)) *
						CAH)
			);
		});

		return `M ${AOX} ${HEIGHT - AOY} L ` + graph.join(" L ") + ` L ${CAW + AOX} ${HEIGHT - AOY}`;
	});

	const xMarkers = $derived.by(() => {
		const markers: { x: number; label: number }[] = [];
		const xMarkerDiff = xMarkerDiffGenerate(distance, 12);

		for (let markerDistance = 0; markerDistance <= distance + distance / 24; markerDistance += xMarkerDiff) {
			markers.push({
				x: AOX + CAW * (markerDistance / distance),
				label: markerDistance
			});
		}

		return markers;
	});

	const yMarkers = $derived.by(() => {
		const markers: { y: number; label: number }[] = [];
		const topMarker = Math.round(maxElevation - 0.06 * (maxElevation - minElevation));
		const yMarkerDiff = Math.round((maxElevation - minElevation) / 15);

		for (let elev = topMarker; elev > minElevation; elev -= yMarkerDiff	) {
			markers.push({
				y: AED + CAH * (1 - (elev - minElevation) / (maxElevation - minElevation)),
				label: elev
			});
		}

		return markers;
	});

</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<!-- svelte-ignore a11y_click_events_have_key_events -->
<svg
	onmousemove={handleMouseMove}
	onclick={handleMouseClick}
	version="1.1"
	xmlns="http://www.w3.org/2000/svg"
	viewBox="0 0 1000 400"
>
	<!-- Background rectangle -->
	<rect id="bg" x="0" y="0" height="100%" width="100%" />

	<!-- Draw the actual line graph -->
	<path class="graph" {d} />

	<!-- Draw the horizontal line on chart -->
	{#if closestCoordinate}
		<line
			class="hline"
			x1={AOX + (closestCoordinate[3] / distance) * CAW}
			x2={AOX + (closestCoordinate[3] / distance) * CAW}
			y1={AED}
			y2={HEIGHT - AOY}
		/>

		<circle
			class="point"
			cx={AOX + (closestCoordinate[3] / distance) * CAW}
			cy={AED + CAH - ((closestCoordinate[2] - minElevation) / (maxElevation - minElevation)) * CAH}
			r="3"
		/>
	{/if}

	<!-- The axes-->
	<line class="axis" x1={AOX} x2={AOX} y1={AED + AAS} y2={HEIGHT - AOY} />
	<line class="axis" x1={AOX} x2={WIDTH - AED - AAS} y1={HEIGHT - AOY} y2={HEIGHT - AOY} />

	<!-- Arrows at the end of the axes -->
	<path class="axis" d="M {AOX - AAS} {AED + AAS} l {AAS} -{AAS} l {AAS} {AAS}" />
	<path class="axis" d="M {WIDTH - AED - AAS} {HEIGHT - AOY - AAS} l {AAS} {AAS} l -{AAS} {AAS}" />

	<!-- Axis markers -->
	{#each xMarkers as m}
		<path class="marker" d="M {m.x} {HEIGHT - AOY} v 5" />
		<text x={m.x} y={HEIGHT - 4} text-anchor="middle">{m.label}</text>
	{/each}
	{#each yMarkers as m}
		<path class="marker" d="M {AOX} {m.y} h -5" />
		<text x={AOX - 7} y={m.y + 4} text-anchor="end">{m.label}</text>
	{/each}
</svg>

<style lang="scss">
	svg {
		aspect-ratio: 10 / 4;

		#bg {
			fill: var(--theme-light);
		}

		line.axis {
			stroke-width: 2;
			stroke: black;
			stroke-linecap: round;
		}

		path.graph {
			fill: var(--theme-contrast);
			stroke-width: 2;
			stroke: none;
			stroke-linecap: round;
		}

		.hline {
			stroke-width: 1;
			stroke: black;
		}

		.marker {
			stroke-width: 2;
			stroke: black;
		}

		text {
			font: 0.8rem cabin;
		}
	}
</style>
