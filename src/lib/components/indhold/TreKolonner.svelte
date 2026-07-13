<script lang="ts">
	import EdJsParser from '../EdJsParser.svelte';

	interface Props {
		data: {
			__component: string;
			id: number;
			Overskrift_1: string;
			Overskrift_2: string;
			Overskrift_3: string;
			Kolonne_1: string;
			Kolonne_2: string;
			Kolonne_3: string;
			Nederst: string;
			Farve: string;
		};
	}

	let { data }: Props = $props();

	let bgColor: string = $state('');
	let textColor = $state('var(--text-color)');
	// svelte-ignore state_referenced_locally
	switch (data.Farve) {
		case 'Mørkeblå':
			bgColor = 'var(--theme-dark)';
			textColor = '#fff';
			break;
		case 'Lyseblå':
			bgColor = 'var(--theme-light)';
			break;
		case 'Orange':
			bgColor = 'var(--theme-contrast)';
			break;
		case 'Hvid':
			bgColor = '#fff';
			break;
		default:
			bgColor = '#fff';
			break;
	}
</script>

<div class="container" style="background-color: {bgColor}; color: {textColor};">
	<div class="three-cols">
		<div class="col">
			<h2>{data.Overskrift_1}</h2>
			<EdJsParser data={JSON.parse(data.Kolonne_1)} />
		</div>
		<div class="col">
			<h2>{data.Overskrift_2}</h2>
			<EdJsParser data={JSON.parse(data.Kolonne_2)} />
		</div>
		<div class="col">
			<h2>{data.Overskrift_3}</h2>
			<EdJsParser data={JSON.parse(data.Kolonne_3)} />
		</div>
	</div>
	<div class="bottom-text"><EdJsParser data={JSON.parse(data.Nederst)} /></div>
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
