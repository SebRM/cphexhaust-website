<script lang="ts">
	import RichText from '#lib/components/public/large/RichText.svelte';
	import type { TreKolonnerBlock } from '#lib/types/blocks.js';

	let { block }: { block: TreKolonnerBlock } = $props();

	const colourMap = {
		dark: {
			bgColor: 'var(--theme-dark)',
			textColor: '#fff'
		},
		light: {
			bgColor: 'var(--theme-light)',
			textColor: 'var(--text-color)'
		},
		contrast: {
			bgColor: 'var(--theme-contrast)',
			textColor: 'var(--text-color)'
		},
		white: {
			bgColor: '#fff',
			textColor: 'var(--text-color)'
		}
	} as const;

	const { bgColor, textColor } = $derived(
		colourMap[block.colour] ?? {
			bgColor: '#fff',
			textColor: 'var(--text-color)'
		}
	);
</script>

<div class="container" style="background-color: {bgColor}; color: {textColor};">
	<div class="three-cols">
		<div class="col">
			<h2>{block.overskrift1 ?? ''}</h2>
			<RichText richText={block.column1} />
		</div>
		<div class="col">
			<h2>{block.overskrift2 ?? ''}</h2>
			<RichText richText={block.column2} />
		</div>
		<div class="col">
			<h2>{block.overskrift3 ?? ''}</h2>
			<RichText richText={block.column3} />
		</div>
	</div>
	<div class="bottom-text"><RichText richText={block.belowColumns} /></div>
</div>

<style lang="scss">
	.container {
		position: relative;
		left: calc(-50vw + 50%);
		width: 100vw;

		box-sizing: border-box;
		padding: clamp(1rem, 1.6vw, 2rem) clamp(1rem, calc(20vw - 11rem), 100rem);

		.three-cols {
			display: flex;
			flex-flow: row nowrap;
			justify-content: space-between;

			.col {
				flex: 0 0 clamp(10rem, 28%, 16rem);
				padding: 1rem;
			}

			h2 {
				font-size: clamp(1.5rem, 3vw, 2.25rem);
			}
		}

		.bottom-text {
			margin: 0.2rem 1rem 1rem 1rem;
		}

		.three-cols,
		.bottom-text,
		:global(p),
		:global(span),
		:global(h1),
		:global(h2),
		:global(h3),
		:global(h4),
		:global(h5),
		:global(h6) {
			color: inherit;
		}

		.bottom-text :global(p) {
			margin: 0;
		}
	}

	@media only screen and (max-width: 640px) {
		.container .three-cols {
			flex-flow: column nowrap;
		}
	}
</style>
