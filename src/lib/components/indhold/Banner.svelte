<script lang="ts">
	import EdJsParser from '../EdJsParser.svelte';

	interface Props {
		overskrift: string;
		data: {
			time: number;
			blocks: { type: string; data: object }[];
			version: string;
		};
	}

	let { overskrift, data }: Props = $props();
</script>

<div class="banner">
	<h2>{overskrift}</h2>

	<EdJsParser {data} />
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
