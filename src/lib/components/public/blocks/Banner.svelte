<script lang="ts">
	import RichText from '#lib/components/public/large/RichText.svelte';
	import type { BannerBlock } from '#lib/types/blocks.js';

	let { block }: { block: BannerBlock } = $props();
</script>

<div class="banner">
	<h2>{block.overskrift ?? ''}</h2>

	<RichText richText={block.richText} />
</div>

<style lang="scss">
	.banner {
		padding: 3rem 1rem 2.2rem 1rem;
		display: flex;
		flex-flow: column nowrap;
		align-items: center;
		gap: 1rem;

		h2 {
			text-align: center;
			font-size: clamp(1.5rem, 10vw, 3rem);
		}

		:global(p),
		:global(a) {
			text-align: center;
			font-size: clamp(1rem, 4vw, 1.25rem);
		}
	}
</style>
