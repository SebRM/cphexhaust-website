<!-- Explains how orienteering maps are drawn. Must be updated if the method in src/lib/functions/maps changes. -->
<script lang="ts">
	import Title from '#lib/components/admin/ui/Title.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';

	let { close }: { close: () => void } = $props();

	// The same square area at three zoom levels. Each level has twice as many tiles in both directions.
	const SIZE = 160;
	const levels = [1, 2, 4].map((count, i) => ({
		x: 20 + i * 220,
		count,
		tiles: Array.from({ length: count ** 2 }, (_, j) => ({
			x: ((j % count) * SIZE) / count,
			y: (Math.floor(j / count) * SIZE) / count
		}))
	}));
</script>

<Popup {close}>
	<article>
		<Title>Sådan tegnes kortet</Title>

		<p>
			En kortfil er ikke et billede, men en liste over stier, højdekurver, bygninger osv. og en beskrivelse af, hvordan
			hvert symbol ser ud. Ruteviseren kan kun vise billeder, så kortet skal tegnes først. Det sker sådan:
		</p>

		<ol>
			<li>Filen læses her i browseren, og du vælger symboler og område.</li>
			<li>Kortets koordinater omregnes, så det passer med GPS-ruterne.</li>
			<li>Kortet tegnes som mange små billeder, der kaldes tiles.</li>
			<li>Alle tiles pakkes i én fil, som uploades, når du gemmer.</li>
		</ol>

		<Subtitle>Placering</Subtitle>

		<p>
			Kortet skal være georefereret, dvs. at filen fortæller, hvor i verden kortet ligger. Ellers kan det ikke placeres
			under ruterne. I forhåndsvisningen kan du gøre kortet gennemsigtigt og sammenligne med OpenStreetMap.
		</p>

		<Subtitle>Symboler</Subtitle>

		<p>
			Kortet tegnes, som det ser ud i OCAD, også når filen er fra OpenOrienteering Mapper. De to programmer fordeler
			f.eks. stregerne i stiplede stier lidt forskelligt, så et kort fra Mapper kan se en smule anderledes ud her.
		</p>

		<Subtitle>Tiles</Subtitle>

		<p>
			Kortet tegnes forfra på hvert zoomniveau, så det altid er skarpt. For hvert niveau er der dobbelt så mange tiles
			på hver led, og derfor giver et stort område hurtigt mange tusinde.
		</p>

		<figure>
			<svg viewBox="0 0 640 200" role="img" aria-label="Det samme område som 1, 4 og 16 tiles på tre zoomniveauer">
				{#each levels as { x, count, tiles }}
					{#each tiles as tile}
						<rect x={x + tile.x} y={tile.y + 2} width={SIZE / count} height={SIZE / count} />
					{/each}
					<text x={x + SIZE / 2} y="186" text-anchor="middle">{count ** 2} {count === 1 ? 'tile' : 'tiles'}</text>
				{/each}
			</svg>
			<figcaption>Det samme område på tre zoomniveauer. Alle tiles er lige store på skærmen.</figcaption>
		</figure>

		<p>
			Selvom filen kan fylde meget, bliver siden ikke langsom. Besøgende henter kun de tiles, som de ser på skærmen.
		</p>
	</article>
</Popup>

<style lang="scss">
	article {
		max-width: 40rem;

		:global(h2) {
			margin: 2rem 0 0.5rem;
		}
	}

	ol {
		margin: 0.5rem 0 1rem;
		padding-left: 1.5rem; // Removed by the global styles.
	}

	li {
		margin-bottom: 0.4rem;
		color: var(--text-color);
	}

	figure {
		margin: 1.5rem 0;
	}

	figcaption {
		margin-top: 0.5rem;
		font-size: 0.9rem;
		opacity: 0.75;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
	}

	rect {
		fill: var(--theme-light);
		fill-opacity: 0.25;
		stroke: var(--theme-dark);
		stroke-width: 2;
	}

	text {
		font-size: 14px;
		fill: var(--theme-dark);
	}
</style>
