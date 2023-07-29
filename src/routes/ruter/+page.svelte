<script lang="ts">
	import Divider from '$lib/components/divider.svelte';
	import Selector from '$lib/components/selector.svelte';
	import Dropdown from '$lib/components/dropdown.svelte';
	import Icon from '@iconify/svelte';

	let downloadTrigger: HTMLElement;
	let selected = 6;
</script>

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
				<span>Download</span>
				<Icon icon="ic:round-download" inline={true} height="1.4rem" />
			</button>
			<Dropdown bind:trigger={downloadTrigger}>
				<p>abcd</p>
				<p>efgh</p>
				<p>ijklmnop</p>
			</Dropdown>
		</div>
		<div class="map" />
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

			.download {
				margin: 0 0 0 auto;
				display: flex;
				align-items: center;
				background-color: transparent;
				border: none;
				font-size: 1rem;
				gap: 0.1rem;
				cursor: pointer;
			}
		}

		.map {
			background-color: beige;
			aspect-ratio: 16 / 9;
		}
	}
</style>
