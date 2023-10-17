<script lang="ts">
	import Carousel from 'svelte-carousel';
	import { browser } from '$app/environment';
	import { PUBLIC_BACKEND } from '$env/static/public';

	import type { Pic } from './types';

	export let pics: Pic[];
</script>

<div class="carousel">
	{#if browser}
		<!-- Sadly the carousel cannot server render because it uses the ResizeObserver API and I cannot figure out how to make the component use the nodejs polyfill on the server. -->
		<Carousel
			dots={false}
			autoplay={true}
			autoplayDuration={3000}
			autoplayProgressVisible={true}
			pauseOnFocus={true}
		>
			{#each pics as pic}
				<div class="image" style="background-image: url({PUBLIC_BACKEND}{pic.attributes.url});" />
			{/each}
		</Carousel>
		<a class="hovered" href="/fotos">
			<span>Se alle billeder</span><span class="i material-icons-round">east</span>
		</a>
	{/if}
</div>

<style lang="scss">
	.carousel {
		flex-grow: 1;
		position: relative;
		width: 1px; // This is hella weird... If I make it auto (default) the child Carousel will make it take up millions of pixels in width. This fixes it.
		background-color: var(--theme-contrast);

		:global(.sc-carousel-progress__container) {
			height: 2px;
			background-color: transparent;
		}

		:global(.sc-carousel__arrow-container) {
			position: absolute;
			top: 50%;
			transform: translateY(-50%) scale(115%);
			z-index: 100;

			&:last-child {
				right: 0.3125rem; // Neccessary to not make it not be right up to the scrollbar
			}
		}

		:global(.sc-carousel-button) {
			background-color: rgba(255, 255, 255, 0.6);
		}
	}

	.hovered {
		position: absolute;
		bottom: 0;
		left: 0;
		height: clamp(2.5rem, 10%, 4rem);
		width: 100%;

		display: flex;
		justify-content: center;
		align-items: center;
		gap: 0.5rem;

		span {
			margin: 0;
			text-align: center;
			font-size: 1.5rem;
		}

		text-decoration: none;
		color: var(--text-color);

		opacity: 0;
		background-color: rgba(255, 255, 255, 0.6);
		transition: opacity 250ms ease-in;
		.i {
			transform: translateX(-0.125rem);
			transition: transform 100ms ease-out;
		}
	}

	.carousel:hover > .hovered {
		opacity: 1;

		&:hover {
			.i {
				transform: translateX(0);
			}
		}
	}

	.image {
		height: 37rem;
		width: 100%;
		background-size: cover;
		background-position: center;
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

		:global(.sc-carousel__arrow-container):first-child {
			left: 0.3125rem; // Neccessary to not make it not be right up to the left side
		}
	}
</style>
