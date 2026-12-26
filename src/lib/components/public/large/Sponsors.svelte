<script lang="ts">
	import { getFileLink } from '#lib/functions/files.ts';
	import type { Sponsor } from '#lib/types/general.js';
	interface Props {
		sponsors: Sponsor[];
	}

	let { sponsors }: Props = $props();
</script>

<div class="sponsors">
	{#if sponsors.length > 0}
		<div class="sponsors-h">
			<h2>Tak til vores sponsorer:</h2>
		</div>
	{/if}
	<div class="sponsor-items">
		{#each sponsors as sponsor}
			{#if sponsor.active}
				<div class="item">
					<a href={sponsor.link}>
						{#if sponsor.logo?.address}
							<img src={getFileLink(sponsor.logo)} alt={sponsor.name} />
						{:else}
							{sponsor.name}
						{/if}
					</a>
				</div>
			{/if}
		{/each}
	</div>
</div>

<style lang="scss">
	.sponsors {
		padding: 2rem 0;
		.sponsors-h {
			display: flex;
			flex-flow: row nowrap;
			justify-content: center;
			h2 {
				color: black;
				font-size: 1.5rem;
				margin-bottom: 0;
			}
		}

		.sponsor-items {
			min-width: clamp(1rem, 80vw, 48rem);
			justify-self: center;
			display: flex;
			flex-flow: row wrap;
			justify-content: space-evenly;
			gap: 1rem;
			margin-top: 1rem;

			.item {
				padding: 0 1rem;
				display: flex;
				flex-flow: column nowrap;
				justify-content: center;
				a {
					img {
						width: 16rem;
					}
				}
			}
		}
	}
</style>
