<script lang="ts">
	import Divider from '$lib/components/Divider.svelte';
	import Selector from '$lib/components/Selector.svelte';
	import Dropdown from '$lib/components/Dropdown.svelte';
	import Map from './Map.svelte';

	let downloadTrigger: HTMLElement;
	let selected = 6;

	let moreInfoVisible = false;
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
					<button class="d-opts"><span class="material-icons-round">route</span>GPX</button>
					<button class="d-opts"><span class="material-icons-round">public</span>KML</button>
					<button class="d-opts"><span class="material-icons-round">description</span>PDF</button>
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
		<div class="info-bar">
			<span class="material-icons-round">straighten</span> <span>5989.2 m</span>
			<span class="material-icons-round">terrain</span> <span>311.3 m</span>
			<button class:visible={moreInfoVisible} on:click={() => (moreInfoVisible = !moreInfoVisible)}
				><span class="material-icons-round"
					>{#if !moreInfoVisible}help{:else}arrow_forward_ios{/if}</span
				></button
			>
		</div>
		<div class="more-info" class:visible={moreInfoVisible}>
			<p>
				Lorem ipsum dolor sit amet consectetur adipisicing elit. Suscipit neque cupiditate nostrum
				ipsa. Expedita, aperiam eveniet eaque aliquam facere, doloremque ullam quibusdam nisi, quia
				nam velit repellendus officia blanditiis dolor?
			</p>
			<p>
				Earum iure quas quo reprehenderit vel vero minus minima eius labore eligendi iste laborum
				quidem sint molestiae inventore quam consectetur non, nesciunt libero.
			</p>
			<p>
				Ea porro at itaque doloribus voluptate a? Et quod ut veritatis pariatur similique iste culpa
				eveniet possimus illo. Modi facere eos laborum voluptates qui. Obcaecati recusandae debitis
				repellendus consequatur iusto a. Iste accusantium molestiae quidem quasi impedit.
			</p>
		</div>
		<div class="altitude-graph" />
	</div>
</main>

<style lang="scss">
	$border-radius: 1.2rem;

	@mixin bar {
		height: 2.2rem;
		padding: 0.7rem;
		box-sizing: border-box;
		background-color: var(--theme-light);
		display: flex;
		align-items: center;

		button {
			display: flex;
			align-items: center;
			background-color: transparent;
			border: none;
			font-size: 1rem;
			cursor: pointer;
		}
	}

	main {
		margin: 2rem auto;
		max-width: 1000px;
		border-radius: $border-radius;

		.top-bar {
			@include bar;
			border-radius: $border-radius $border-radius 0 0;

			button {
				margin-left: 0.2rem;

				&.download {
					margin-left: auto;
				}
			}
		}

		.d-opts {
			margin: 0.1rem;
			display: flex;
			flex-direction: row;
			gap: 0.3rem;
		}

		.info-bar {
			@include bar;

			gap: 0.2rem;

			:nth-child(2) {
				margin-right: 1rem;
			}

			:last-child {
				margin-left: auto;
				transition: rotate 400ms ease-out;

				&.visible {
					rotate: 270deg;
				}
			}
		}

		.more-info {
			padding: 0 0.7rem;
			box-sizing: border-box;
			background-color: var(--theme-light);
			max-height: 0;
			overflow: hidden;

			transition: max-height 300ms, padding 200ms ease-in; /* up */

			&.visible {
				max-height: 40rem;
				padding: 0.7rem;
				transition: max-height 500ms ease-out, padding 300ms; /* down */
			}
		}
	}
</style>
