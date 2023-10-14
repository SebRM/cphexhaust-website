<script lang="ts">
	import EdJsParser from './EdJsParser.svelte';

	export let data: {
		Overskrift_1: string;
		Overskrift_2: string;
		Overskrift_3: string;
		Kolonne_1: string;
		Kolonne_2: string;
		Kolonne_3: string;
		Bundtekst: string;
	};
</script>

<footer>
	<div class="footer-cols">
		<div class="col">
			<h2 class="col-h">{data.Overskrift_1}</h2>
			<EdJsParser data={JSON.parse(data.Kolonne_1)} />
		</div>
		<div class="col">
			<h2 class="col-h">{data.Overskrift_2}</h2>
			<EdJsParser data={JSON.parse(data.Kolonne_2)} />
		</div>
		<div class="col">
			<h2 class="col-h">{data.Overskrift_3}</h2>
			<EdJsParser data={JSON.parse(data.Kolonne_3)} />
		</div>
	</div>
	<div class="sok-lines">
		<div class="line y" />
		<div class="line b" />
		<div class="line g" />
	</div>
	<div class="footer-bottom">
		<span>{data.Bundtekst}</span>
	</div>
</footer>

<style lang="scss">
	footer {
		margin-top: auto;

		:global(h2),
		:global(p),
		:global(span) {
			color: white;
		}
	}

	.footer-cols {
		--padding: clamp(1.5rem, 4vw, 3.5rem);
		display: flex;
		flex-flow: row nowrap;
		gap: 1.25rem;
		padding: var(--padding, 3rem);
		padding-bottom: calc(var(--padding, 3rem) - 0.8rem);
		justify-content: space-between;

		background-color: #3b3838;

		.col {
			max-width: 15rem;
			flex: 1 1 0px;

			h2 {
				font-size: 1.5rem;
			}
		}
	}

	.sok-lines {
		background-color: #3b3838;
		height: 1rem;
		display: flex;
		flex-flow: column nowrap;
		justify-content: space-between;

		.line {
			width: 100%;
			height: 0.25rem;
		}

		.y {
			background-color: #e2dc6e;
		}
		.b {
			background-color: #5287c9;
		}
		.g {
			background-color: #62af6b;
		}
	}

	.footer-bottom {
		height: 2.5rem;
		background-color: #181717;
		display: grid;
		place-items: center;
		span {
			font-size: 0.8rem;
		}
	}

	@media only screen and (max-width: 650px) {
		.footer-cols {
			flex-flow: column nowrap;
			.col {
				max-width: fit-content;
			}
		}
	}

	@media only screen and (min-width: 1088px) {
		.footer-cols {
			padding: var(--padding) calc((100vw - 1000px) / 2);
		}
	}
</style>
