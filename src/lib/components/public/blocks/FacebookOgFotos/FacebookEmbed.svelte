<script lang="ts">
	import { page } from '$app/state';
	import { untrack } from 'svelte';

	// Facebook's feed has rounded corners, which can't be styled. Cutting this many px off every side makes them square.
	const CROP = 6;

	// The size of the feed's container, measured in the browser
	let width = $state(0);
	let height = $state(0);

	// The size the feed was last loaded with
	let loadedSize = $state.raw<{ width: number; height: number }>();

	// Facebook only fits the feed to its container when it loads, so it must be reloaded when the size changes.
	$effect(() => {
		if (!width || !height) return;
		const size = { width, height };

		if (!untrack(() => loadedSize)) {
			loadedSize = size;
			return;
		}

		// Waits until the resizing has stopped, to avoid reloading constantly
		const timer = setTimeout(() => (loadedSize = size), 300);
		return () => clearTimeout(timer);
	});

	const src = $derived.by(() => {
		if (!loadedSize) return;

		const params = new URLSearchParams({
			href: `https://www.facebook.com/${page.data.integrations.facebook}`,
			tabs: 'timeline', // Without this, only the header and follow button are shown
			width: String(Math.min(Math.max(loadedSize.width + 2 * CROP, 180), 500)), // The limits set by Facebook
			height: String(loadedSize.height + 2 * CROP),
			small_header: 'true',
			hide_cover: 'false',
			hide_cta: 'true',
			adapt_container_width: 'true',
			locale: 'da_DK'
		});
		return `https://www.facebook.com/plugins/page.php?${params}`;
	});
</script>

<div class="embedded" style:--crop="{CROP}px">
	<h2>Se det nyeste fra vores facebookside</h2>
	<div class="feed" bind:clientWidth={width} bind:clientHeight={height}>
		<!-- Recreated when the address changes, as changing src on an existing iframe adds a step to the browser history -->
		{#key src}
			{#if src}
				<iframe title="Facebook feed" {src} loading="lazy"></iframe>
			{/if}
		{/key}
	</div>
</div>

<style lang="scss">
	.embedded {
		--gap: 1.25rem; // The space around the feed, and above the heading
		--feed-max-width: calc(500px - 2 * var(--crop)); // Facebook's feed can be at most 500 px wide

		display: flex;
		flex-flow: column nowrap;
		align-items: center;
		gap: var(--gap);
		flex-shrink: 0;

		box-sizing: border-box;
		width: clamp(350px, 40vw, var(--feed-max-width) + 2 * var(--gap));
		padding: var(--gap);
		background-color: var(--theme-contrast);

		h2 {
			font-size: 1.5rem;
			line-height: 1.2;
			margin: 0;
			text-align: center;
		}

		.feed {
			flex: 1 1 0; // Fills the height that is left below the heading
			width: 100%;
			max-width: var(--feed-max-width);
			overflow: hidden;
		}

		iframe {
			display: block;
			border: none;
			height: calc(100% + 2 * var(--crop));
			width: calc(100% + 2 * var(--crop));
			margin: calc(-1 * var(--crop));
		}
	}

	@media only screen and (max-width: 900px) {
		.embedded {
			width: 100%;

			.feed {
				flex: none;
				height: 33rem;
			}
		}
	}
</style>
