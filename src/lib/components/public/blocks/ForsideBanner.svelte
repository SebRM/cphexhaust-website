<script lang="ts">
	import type { ForsideBannerBlock } from '#lib/types/blocks.js';

	let { block }: { block: ForsideBannerBlock } = $props();
</script>

<div class="banner">
	<h1>{block.overskrift ?? ''}</h1>
	{#if block.button}
		<a href={block.buttonLink ?? ''}>👉 {block.underoverskrift ?? ''} 👈</a>
	{:else}
		<h2>{block.underoverskrift ?? ''}</h2>
	{/if}
</div>

<style lang="scss">
	/*
	The text is kept inside the part of the background that is always white, between the clouds and the trees.
	In the 1280 x 720 px image, that is the 480 px wide area in the middle, from 111 px to 461 px from the top.
	If the image is replaced, these numbers must be updated.
	*/
	.banner {
		--height: max(100vh - 4.4rem - 1px, 10rem); // Fills the screen below the header
		--unit: max(100vw / 1280, var(--height) / 720); // The size of 1 image px on screen (background-size: cover)
		// Distances from the bottom of the banner. The top of the image is cropped on wide screens.
		--white-top: min(609 * var(--unit), var(--height));
		// On wide but low screens, the image is moved down to keep enough white space for the text
		--white-bottom: min(259 * var(--unit), var(--white-top) - max(7.5rem, var(--height) * 0.45));

		display: flex;
		flex-direction: column;
		align-items: center;
		justify-content: center;
		gap: calc(16 * var(--unit));

		box-sizing: border-box;
		width: 100vw;
		height: var(--height);
		margin-top: -1rem; // Cancels the padding of <main>
		padding: calc(var(--height) - var(--white-top)) 1rem var(--white-bottom);
		background: url('/baggrund-2025.svg') no-repeat center bottom calc(var(--white-bottom) - 259 * var(--unit)) / cover;

		// Follows the image, but is limited on narrow (vw) and low (white area) screens
		--heading-size: min(55 * var(--unit), 10vw, (var(--white-top) - var(--white-bottom)) * 0.25);
		--text-width: calc(480 * var(--unit));

		@media (max-width: 650px) {
			--height: min(55vh + 25vw, 115vw); // The limit avoids too much white space on tall phones
			--heading-size: min(62 * var(--unit), 10vw);
			--text-width: calc(540 * var(--unit)); // Can be wider here, as the text is far above the trees
		}

		h1,
		h2,
		a {
			box-sizing: border-box;
			max-width: var(--text-width);
			margin: 0;
			text-align: center;
			text-wrap: balance;
			animation: text-in 0.2s ease-out;
		}

		h1 {
			font-size: var(--heading-size);
			color: var(--theme-dark);
		}

		h2 {
			font-size: max(1rem, var(--heading-size) * 0.43);
			color: var(--theme-light);
		}

		a {
			font-size: max(1rem, var(--heading-size) * 0.34);
			padding: 0.4em 0.8em 0.6em;
			border-radius: 1.2em;
			background-color: var(--theme-dark);
			color: white;
			text-decoration: none;

			&:hover {
				transform: scale(1.08);
			}
		}
	}

	@keyframes text-in {
		from {
			opacity: 0;
			transform: translateY(-1rem);
		}
	}
</style>
