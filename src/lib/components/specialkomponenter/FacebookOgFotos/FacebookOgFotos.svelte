<script lang="ts">
	import FacebookEmbed from './FacebookEmbed.svelte';
	import PhotoCarousel from './PhotoCarousel.svelte';
	import type { Pic } from './types';

	interface Props {
		pics: Pic[];
	}

	let { pics }: Props = $props();

	function shuffleArray(array: Pic[]) {
		for (let i = array.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[array[i], array[j]] = [array[j], array[i]];
		}
	}
	// svelte-ignore state_referenced_locally
	shuffleArray(pics);
</script>

<section class="fb-and-photos">
	<FacebookEmbed />
	<PhotoCarousel {pics} />
</section>

<style lang="scss">
	section {
		width: 100vw;
		height: 37rem;
		display: flex;
		flex-flow: row nowrap;
		position: relative;
		left: calc(-50vw + 50%);
	}

	@media only screen and (max-width: 900px) {
		section {
			display: block;
			height: auto;
		}
	}
</style>
