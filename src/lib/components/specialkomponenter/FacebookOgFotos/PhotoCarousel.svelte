<script lang="ts">
	import Carousel from 'svelte-carousel';
	import { browser } from '$app/environment';

	import type { Pic } from './types';

	export let pics: Pic[];
</script>

<div class="carousel">
	{#if browser}
		<!-- Sadly the carousel cannot server render because it uses the ResizeObserver API and I cannot figure out how to make the component use the nodejs polyfill on the server. -->
		<Carousel
			height="100%"
			dots={false}
			autoplay={true}
			autoplayDuration={5000}
			autoplayProgressVisible={true}
			pauseOnFocus={true}
		>
			{#each pics as pic}
				<div class="image">
					<span>{pic.attributes.formats.medium.url}</span>
				</div>
			{/each}
		</Carousel>
	{/if}
</div>

<style lang="scss">
	.carousel {
		flex-grow: 1;
		width: 1px; // This is hella weird... If I make it auto (default) the child Carousel will make it take up millions of pixels in width. This fixes it.
		background-color: var(--theme-contrast);

		:global(.sc-carousel-progress__container) {
			height: 1px;
			background-color: transparent;
		}

		:global(.sc-carousel__arrow-container) {
			position: absolute;
			top: 50%;
			transform: translateY(-50%);
			z-index: 100;

			&:last-child {
				right: 0;
			}
		}
	}

	.image {
		height: 37rem;
		width: 100%;
		background-color: lightgreen;
	}

	@media only screen and (max-width: 900px) {
		.carousel {
			flex: 0;
			width: 100vw;
			height: clamp(16rem, 60vw, 30rem);
		}

		.image {
			height: clamp(16rem, 60vw, 30rem);
		}
	}
</style>
