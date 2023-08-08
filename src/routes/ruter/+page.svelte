<script lang="ts">
	import Divider from '$lib/components/Divider.svelte';
	import Selector from '$lib/components/Selector.svelte';
	import Dropdown from '$lib/components/Dropdown.svelte';
	import Map from './Map.svelte';

	let downloadTrigger: HTMLElement;
	let selected = 6;
</script>

<svelte:head>
	<!-- Add google material icons (round) and Maplibre GL JS styling, respectively. -->
	<link href="https://fonts.googleapis.com/icon?family=Material+Icons+Round" rel="stylesheet" />
	<link href="https://unpkg.com/maplibre-gl@latest/dist/maplibre-gl.css" rel="stylesheet" />
</svelte:head>

<main>
	<h1>Ruter</h1>
	<div class="routes">
		<div class="top-bar">
			<Selector id={6} {selected} onclick={() => (selected = 6)}>6 km</Selector>
			<Divider />
			<Selector id={12} {selected} onclick={() => (selected = 12)}>12 km</Selector>
			<Divider />
			<Selector id={21} {selected} onclick={() => (selected = 21)}>21 km</Selector>

			<button class="download" bind:this={downloadTrigger}>
				<span class="material-icons-round"> download </span>
				<Dropdown bind:trigger={downloadTrigger}>
					<p><span class="material-icons-round">route</span>GPX</p>
					<p><span class="material-icons-round">public</span>KML</p>
					<p><span class="material-icons-round">description</span>PDF</p>
				</Dropdown>
			</button>
			<button>
				<span class="material-icons-round"> layers </span>
			</button>
			<button>
				<span class="material-icons-round"> fullscreen </span>
			</button>
		</div>
		<Map />
		<div class="data-bar" />
		<div class="altitude-graph" />
	</div>
</main>

<style lang="scss">
	$border-radius: 1.2rem;

	main {
		margin: 2rem auto;
		max-width: 1000px;
		border-radius: $border-radius;

		.top-bar {
			height: 2.2rem;
			padding: 0.7rem;
			box-sizing: border-box;
			background-color: var(--theme-light);
			border-radius: $border-radius $border-radius 0 0;
			display: flex;
			align-items: center;

			button {
				display: flex;
				align-items: center;
				background-color: transparent;
				border: none;
				font-size: 1rem;
				cursor: pointer;
				margin-left: 0.18rem;

				&.download {
					margin-left: auto;
				}
			}
		}
	}
</style>
