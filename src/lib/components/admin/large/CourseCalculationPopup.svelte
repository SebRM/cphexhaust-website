<!-- Explains how courses are calculated. Must be updated if the method in courseParser.ts or elevations.ts changes. -->
<script lang="ts">
	import Title from '#lib/components/admin/ui/Title.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';

	let { close }: { close: () => void } = $props();

	type Point = [x: number, y: number];

	const da = (value: number, decimals: number) =>
		value.toLocaleString('da-DK', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
	const toPath = (points: Point[]) => points.map((point) => point.join(',')).join(' ');
	const sumOfRises = (heights: number[]) =>
		heights.reduce((sum, height, i) => sum + (i > 0 ? Math.max(height - heights[i - 1], 0) : 0), 0);

	// The illustrations are calculated in the same way as real courses, so they always match the explanation.

	// Splits a line into pieces of at most the given length. Returns the added points for each segment.
	const split = (vertices: Point[], maxLength: number) =>
		vertices.slice(1).map(([x2, y2], i) => {
			const [x1, y1] = vertices[i];
			const length = Math.hypot(x2 - x1, y2 - y1);
			const pieces = Math.ceil(length / maxLength);
			const points = Array.from({ length: pieces - 1 }, (_, j): Point => {
				const t = (j + 1) / pieces;
				return [x1 + (x2 - x1) * t, y1 + (y2 - y1) * t];
			});
			return { length, pieces, points, middle: [(x1 + x2) / 2, (y1 + y2) / 2] };
		});

	// 1. Splitting the route. 60 units are 1 metre.
	const SPLIT_SCALE = 60;
	const splitVertices: Point[] = [
		[50, 170],
		[230, 90],
		[400, 130],
		[590, 40]
	];
	const splitSegments = split(splitVertices, SPLIT_SCALE);

	// 2. The terrain model. Each cell is 40 units, so 100 units are 1 metre.
	const CELL = 40;
	const cells = Array.from({ length: 16 * 6 }, (_, i) => {
		const column = i % 16;
		const row = Math.floor(i / 16);
		const height = 21 + Math.sin(column / 3.2) * 0.6 + Math.cos(row / 2.5 + column / 9) * 0.5;
		return { x: column * CELL, y: row * CELL, height };
	});
	const gridVertices: Point[] = [
		[20, 205],
		[270, 95],
		[425, 150],
		[620, 50]
	];
	const gridPoints = split(gridVertices, 100).flatMap(({ points }) => points);

	// 3. Boxes around each stretch of the route, which is a smooth curve through these points (a Catmull-Rom spline).
	const BOXES = 14;
	const boxCorners: Point[] = [
		[60, 205],
		[85, 115],
		[180, 45],
		[290, 65],
		[350, 145],
		[430, 205],
		[530, 215],
		[590, 145],
		[540, 60],
		[445, 50],
		[392, 120],
		[375, 210],
		[305, 255],
		[220, 205],
		[140, 250],
		[65, 235]
	];
	const boxRoute = boxCorners.slice(1).flatMap((end, i) => {
		const start = boxCorners[i];
		const before = boxCorners[i - 1] ?? start;
		const after = boxCorners[i + 2] ?? end;
		return Array.from({ length: 40 }, (_, j): Point => {
			const t = j / 39;
			const curve = (axis: 0 | 1) =>
				0.5 *
				(2 * start[axis] +
					(end[axis] - before[axis]) * t +
					(2 * before[axis] - 5 * start[axis] + 4 * end[axis] - after[axis]) * t ** 2 +
					(3 * start[axis] - before[axis] - 3 * end[axis] + after[axis]) * t ** 3);
			return [curve(0), curve(1)];
		});
	});

	// Divide the route into stretches of equal length.
	let boxRouteLength = 0;
	const boxDistances = boxRoute.map(([x, y], i) => {
		if (i > 0) boxRouteLength += Math.hypot(x - boxRoute[i - 1][0], y - boxRoute[i - 1][1]);
		return boxRouteLength;
	});
	const boxes = Array.from({ length: BOXES }, (_, i) => {
		const stretch = boxRoute.filter(
			(_, j) =>
				boxDistances[j] >= (i / BOXES) * boxRouteLength - 3 && boxDistances[j] <= ((i + 1) / BOXES) * boxRouteLength + 3
		);
		const xs = stretch.map(([x]) => x);
		const ys = stretch.map(([, y]) => y);
		const [x, y] = [Math.min(...xs) - 6, Math.min(...ys) - 6];
		return { x, y, width: Math.max(...xs) + 6 - x, height: Math.max(...ys) + 6 - y };
	});

	// 4. Bilinear interpolation between four cell centres.
	const corners = { topLeft: 20, topRight: 20.4, bottomLeft: 20.2, bottomRight: 20.8 };
	const across = 0.7;
	const down = 0.4;
	const upper = corners.topLeft + (corners.topRight - corners.topLeft) * across;
	const lower = corners.bottomLeft + (corners.bottomRight - corners.bottomLeft) * across;
	const interpolated = upper + (lower - upper) * down;
	const pointX = 80 + across * 140;
	const pointY = 80 + down * 140;

	// 5. Walking diagonally across an even hillside, with a point every metre. The ground rises 6 cm per cell sideways.
	const hillside = Array.from({ length: 17 }, (_, metre) => {
		const column = 0.25 + (metre * 2.5) / Math.hypot(1, 0.9);
		const row = 0.9 + column * 0.9;
		return {
			x: 60 + metre * 34,
			nearest: (Math.floor(column) - Math.floor(row)) * 6,
			smooth: (column - row) * 6
		};
	});
	const hillsideY = (cm: number) => 120 - cm * 4;
	const nearestRise = sumOfRises(hillside.map(({ nearest }) => nearest));
	const smoothRise = sumOfRises(hillside.map(({ smooth }) => smooth));

	// 6. Total ascent.
	const profile = [10, 10.6, 11.4, 12, 11.6, 11, 11.8, 13, 14, 13.4].map((height, i) => ({
		height,
		x: 60 + i * 58,
		y: 190 - (height - 10) * 35
	}));
	const profileSteps = profile
		.slice(1)
		.map((to, i) => ({ from: profile[i], to, rises: to.height > profile[i].height }));
	const profileRise = sumOfRises(profile.map(({ height }) => height));

	// 7. Choosing points for the graph: the first point at or after every 5 metres, and always the last.
	const chartPoints = [0];
	for (const [length, pieces] of [
		[3.3, 4],
		[6.6, 7],
		[4.2, 5],
		[3.5, 4]
	]) {
		const start = chartPoints[chartPoints.length - 1];
		for (let i = 1; i <= pieces; i++) chartPoints.push(start + (length * i) / pieces);
	}
	let nextChartPoint = 0;
	const chosenPoints = chartPoints.map((metres, i) => {
		const chosen = metres >= nextChartPoint || i === chartPoints.length - 1;
		if (chosen) nextChartPoint = (Math.floor(metres / 5) + 1) * 5;
		return { x: 40 + metres * 31, chosen };
	});
</script>

<Popup {close}>
	<article>
		<Title>Sådan beregnes ruterne</Title>

		<p>
			Når du trykker på "Beregn" på en rute, finder hjemmesiden rutens længde, dens samlede stigning og den højdeprofil,
			som vises i ruteviseren. Her kan du læse hvordan.
		</p>

		<p>Kort fortalt sker der følgende:</p>

		<ol>
			<li>Ruten deles op i punkter med højst 1 meter imellem.</li>
			<li>Terrænet omkring ruten hentes fra Danmarks Højdemodel.</li>
			<li>Højden i hvert punkt beregnes ud fra de fire nærmeste målinger i modellen.</li>
			<li>Alle stykker, hvor det går opad, lægges sammen til den samlede stigning.</li>
			<li>Et punkt for ca. hver 5. meter gemmes til grafen.</li>
		</ol>

		<Subtitle>1. Ruten deles op i små stykker</Subtitle>

		<p>
			En GPX- eller KML-fil består af en række punkter med rette linjer imellem. Vi kalder dem knækpunkter, fordi ruten
			kun kan skifte retning dér. Der kan være mange meter mellem to knækpunkter, og så ville vi overse bakker og
			grøfter på vejen.
		</p>
		<p>
			Derfor deles hver linje op i lige store stykker på højst 1 meter. Er en linje f.eks. 3,3 meter lang, deles den i
			fire stykker på 82 cm. Alle de oprindelige knækpunkter beholdes, så ruten ikke ændrer form.
		</p>

		<figure>
			<svg
				viewBox="0 0 640 225"
				role="img"
				aria-label="En rute med fire knækpunkter, hvor linjerne er delt i lige store stykker"
			>
				<polyline class="route" points={toPath(splitVertices)} />
				{#each splitSegments as { length, pieces, points, middle }}
					{#each points as [x, y]}
						<circle class="added" cx={x} cy={y} r="5" />
					{/each}
					<text x={middle[0] + 10} y={middle[1] + 52} text-anchor="middle">
						{da(length / SPLIT_SCALE, 1)} m = {pieces} × {da((length / SPLIT_SCALE / pieces) * 100, 0)} cm
					</text>
				{/each}
				{#each splitVertices as [x, y]}
					<circle class="vertex" cx={x} cy={y} r="8" />
				{/each}
				<circle class="vertex" cx="58" cy="210" r="8" />
				<text x="74" y="215">Knækpunkt fra filen</text>
				<circle class="added" cx="258" cy="210" r="5" />
				<text x="272" y="215">Tilføjet punkt</text>
			</svg>
			<figcaption>
				Hver linje deles for sig, så afstanden mellem punkterne varierer en smule, men er aldrig over 1 meter.
			</figcaption>
		</figure>

		<p>
			Rutens længde er summen af alle linjernes længde. Den måles vandret som på et kort, så det tæller ikke med, at en
			skrå bakke er en anelse længere at løbe op ad.
		</p>

		<Subtitle>2. Terrænet hentes fra Danmarks Højdemodel</Subtitle>

		<p>
			Danmarks Højdemodel laves af Klimadatastyrelsen ud fra laserscanninger fra fly. Vi bruger den udgave, der viser
			selve jordoverfladen uden træer og bygninger. Modellen er et stort gitter af felter på 40 × 40 cm, og hvert felt
			har én højde i meter over havet.
		</p>

		<figure>
			<svg
				viewBox="0 0 640 240"
				role="img"
				aria-label="Højdemodellens felter med en højde i hvert felt og ruten tegnet ovenpå"
			>
				{#each cells as { x, y, height }}
					<rect class="cell" {x} {y} width={CELL} height={CELL} style:fill-opacity={(height - 19.8) / 2.8} />
					<text class="small" x={x + CELL / 2} y={y + CELL / 2 + 4} text-anchor="middle">{da(height, 1)}</text>
				{/each}
				<polyline class="route" points={toPath(gridVertices)} />
				{#each gridPoints as [x, y]}
					<circle class="added" cx={x} cy={y} r="5" />
				{/each}
				{#each gridVertices as [x, y]}
					<circle class="vertex" cx={x} cy={y} r="8" />
				{/each}
			</svg>
			<figcaption>Hvert felt er 40 × 40 cm, og tallet er højden i meter. Jo mørkere felt, jo højere terræn.</figcaption>
		</figure>

		<p>
			Hele modellen er alt for stor til at hente. I stedet deles ruten op i strækninger på 60 punkter, altså højst 60
			meter, og for hver strækning hentes kun en lille kasse med terrænet omkring. Der hentes otte kasser ad gangen, da
			det er meget hurtigere end at hente én stor.
		</p>

		<figure>
			<svg
				viewBox="0 0 640 290"
				role="img"
				aria-label="En rute set fra oven med et sving, der krydser sig selv, dækket af små kasser"
			>
				{#each boxes as box}
					<rect class="box" {...box} />
				{/each}
				<polyline class="route" points={toPath(boxRoute)} />
				<circle class="vertex" cx={boxCorners[0][0]} cy={boxCorners[0][1]} r="8" />
				<text x={boxCorners[0][0] - 16} y={boxCorners[0][1] + 5} text-anchor="end">Start</text>
				<circle
					class="vertex"
					cx={boxCorners[boxCorners.length - 1][0]}
					cy={boxCorners[boxCorners.length - 1][1]}
					r="8"
				/>
				<text
					x={boxCorners[boxCorners.length - 1][0] - 16}
					y={boxCorners[boxCorners.length - 1][1] + 5}
					text-anchor="end"
				>
					Mål
				</text>
			</svg>
			<figcaption>
				Ruten set fra oven. Små kasser følger den tæt, så vi undgår at hente en masse terræn, som ruten aldrig kommer
				forbi.
			</figcaption>
		</figure>

		<Subtitle>3. Højden i hvert punkt beregnes</Subtitle>

		<p>
			Rutens punkter rammer næsten aldrig præcis midt i et felt. Derfor bruger vi de fire felter, hvis midtpunkter
			ligger tættest omkring punktet, og beregner et vægtet gennemsnit. Jo tættere punktet er på et midtpunkt, jo mere
			tæller feltets højde. Metoden hedder <i>bilineær interpolation</i>.
		</p>

		<figure>
			<svg
				viewBox="0 0 640 300"
				role="img"
				aria-label="Et punkt mellem fire feltmidtpunkter og de tre trin i beregningen af dets højde"
			>
				{#each [[10, 10], [150, 10], [10, 150], [150, 150]] as [x, y]}
					<rect class="cell faint" {x} {y} width="140" height="140" />
				{/each}
				<line class="guide" x1="80" y1="80" x2="220" y2="80" />
				<line class="guide" x1="80" y1="220" x2="220" y2="220" />
				<line class="guide strong" x1={pointX} y1="80" x2={pointX} y2="220" />

				{#each [[80, 80, corners.topLeft], [220, 80, corners.topRight], [80, 220, corners.bottomLeft], [220, 220, corners.bottomRight]] as [x, y, height]}
					<circle class="centre" cx={x} cy={y} r="6" />
					<text {x} y={y === 80 ? y - 16 : y + 28} text-anchor="middle">{da(height, 1)} m</text>
				{/each}

				<circle class="step" cx={pointX} cy="80" r="11" />
				<text class="number" x={pointX} y="84.5" text-anchor="middle">1</text>
				<circle class="step" cx={pointX} cy="220" r="11" />
				<text class="number" x={pointX} y="224.5" text-anchor="middle">2</text>
				<circle class="step result" cx={pointX} cy={pointY} r="11" />
				<text class="number" x={pointX} y={pointY + 4.5} text-anchor="middle">3</text>

				{#each [{ y: 60, title: 'Mellem de to øverste', detail: `${da(across * 100, 0)} % af vejen fra ${da(corners.topLeft, 1)} til ${da(corners.topRight, 1)}`, height: upper }, { y: 140, title: 'Mellem de to nederste', detail: `${da(across * 100, 0)} % af vejen fra ${da(corners.bottomLeft, 1)} til ${da(corners.bottomRight, 1)}`, height: lower }, { y: 220, title: 'Mellem trin 1 og 2', detail: `${da(down * 100, 0)} % af vejen fra ${da(upper, 2)} til ${da(lower, 2)}`, height: interpolated }] as { y, title, detail, height }, i}
					<circle class={['step', { result: i === 2 }]} cx="341" cy={y - 5} r="11" />
					<text class="number" x="341" y={y - 0.5} text-anchor="middle">{i + 1}</text>
					<text class="bold" x="362" {y}>{title}</text>
					<text x="362" y={y + 21}>{detail}</text>
					<text class={['bold', { accent: i === 2 }]} x="362" y={y + 42}>= {da(height, 2)} m</text>
				{/each}
			</svg>
			<figcaption>
				Punktet på ruten er nummer 3. Først findes højden lige over og lige under det, og derefter højden imellem dem.
			</figcaption>
		</figure>

		<p>
			Det ville være nemmere bare at bruge højden fra det nærmeste felt, men så ville hvert skift mellem to felter blive
			til et lille trappetrin. Løber man f.eks. på skrå hen over en jævn skråning, ville ruten se ud til at hoppe op og
			ned undervejs, og alle de små hop ville blive talt med som stigning.
		</p>

		<figure>
			<svg
				viewBox="0 0 640 210"
				role="img"
				aria-label="Nærmeste felt giver en takket højdeprofil, mens bilineær interpolation giver en jævn"
			>
				<line class="axis" x1="45" y1="160" x2="620" y2="160" />
				<text class="small" x="620" y="176" text-anchor="end">Afstand</text>
				<text class="small" x="45" y="22">Højde</text>
				<line class="axis" x1="45" y1="30" x2="45" y2="160" />
				<polyline class="nearest" points={toPath(hillside.map(({ x, nearest }) => [x, hillsideY(nearest)]))} />
				<polyline class="smooth" points={toPath(hillside.map(({ x, smooth }) => [x, hillsideY(smooth)]))} />
				<line class="nearest" x1="45" y1="197" x2="75" y2="197" />
				<text x="83" y="202">Nærmeste felt: {da(nearestRise, 0)} cm stigning</text>
				<line class="smooth" x1="335" y1="197" x2="365" y2="197" />
				<text x="373" y="202">Vores metode: {da(smoothRise, 0)} cm stigning</text>
			</svg>
			<figcaption>Et tænkt eksempel med 16 meter på skrå hen over en jævn skråning.</figcaption>
		</figure>

		<Subtitle>4. Stigningen lægges sammen</Subtitle>

		<p>
			Nu har vi en højde for hver meter af ruten. Programmet går punkterne igennem fra start til slut og sammenligner
			hvert punkt med det forrige. Går det opad, lægges forskellen til den samlede stigning. Går det nedad, tælles det
			ikke med.
		</p>

		<figure>
			<svg viewBox="0 0 640 225" role="img" aria-label="En højdeprofil, hvor de stykker, der går opad, er fremhævet">
				<line class="axis" x1="45" y1="200" x2="600" y2="200" />
				{#each profileSteps as { from, to, rises }}
					<line class={rises ? 'rise' : 'fall'} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
				{/each}
				{#each profile as { x, y }}
					<circle class="centre" cx={x} cy={y} r="4" />
				{/each}
				<text class="bold accent" x="120" y="130" text-anchor="end">+ 2 m</text>
				<text x="285" y="112">− 1 m</text>
				<text class="bold accent" x="430" y="90" text-anchor="end">+ 3 m</text>
				<text class="bold" x="45" y="24">Samlet stigning: 2 + 3 = {da(profileRise, 0)} m</text>
			</svg>
			<figcaption>Kun de orange stykker tæller med. Nedstigningen på 1 meter trækkes ikke fra.</figcaption>
		</figure>

		<p>
			Alle stigninger tæller med, uanset hvor små de er. Derfor kommer selv små grøfter og knolde med i det samlede tal.
		</p>

		<Subtitle>5. Punkter til grafen vælges ud</Subtitle>

		<p>
			Et punkt for hver meter er mere, end man kan se på grafen, og det ville gøre siden langsommere at hente. Derfor
			gemmes kun det første punkt efter hver 5. meter samt det allersidste. Hvert punkt gemmes med placering, højde og
			afstand fra start.
		</p>

		<figure>
			<svg
				viewBox="0 0 640 130"
				role="img"
				aria-label="En række punkter, hvor det første efter hver femte meter er valgt ud"
			>
				{#each [0, 5, 10, 15] as metres}
					<line class="guide" x1={40 + metres * 31} y1="20" x2={40 + metres * 31} y2="72" />
					<text class="small" x={40 + metres * 31} y="90" text-anchor="middle">{metres} m</text>
				{/each}
				<line class="route" x1="40" y1="46" x2={chosenPoints[chosenPoints.length - 1].x} y2="46" />
				{#each chosenPoints as { x, chosen }}
					<circle class={chosen ? 'vertex' : 'added'} cx={x} cy="46" r={chosen ? 8 : 5} />
				{/each}
				<circle class="vertex" cx="48" cy="117" r="8" />
				<text x="64" y="122">Gemmes til grafen</text>
				<circle class="added" cx="238" cy="117" r="5" />
				<text x="252" y="122">Bruges kun til at beregne stigningen</text>
			</svg>
			<figcaption>Udvælgelsen påvirker kun grafen. Den samlede stigning er beregnet ud fra alle punkterne.</figcaption>
		</figure>

		<Subtitle>Hvor præcist er resultatet?</Subtitle>

		<ul>
			<li>
				<b>Rutens placering betyder mest.</b> Da vi flyttede 6 km-ruten fra 2026 bare 1 meter til siden, ændrede stigningen
				sig med op til 4 meter ud af 178. Tegn derfor ruten så præcist som muligt.
			</li>
			<li>
				<b>Flere punkter ville næsten ikke hjælpe.</b> Med et punkt for hver 10 cm bliver højdeprofilen stort set den samme:
				99 % af den ligger inden for 2,4 cm.
			</li>
			<li>
				<b>Ure og apps viser ofte noget andet.</b> De bruger typisk andre højdedata eller udglatter små bakker. Det betyder
				ikke, at beregningen her er forkert.
			</li>
			<li>
				<b>Ruter skal være beregnet på samme måde for at kunne sammenlignes.</b> Metoden blev ændret i december 2026 og giver
				2-3 % mere stigning på 2026-ruterne end den gamle. Tryk på "Beregn" igen på ældre ruter, hvis de skal sammenlignes
				med nye.
			</li>
		</ul>
	</article>
</Popup>

<style lang="scss">
	article {
		max-width: 40rem;

		:global(h2) {
			margin: 2.5rem 0 0.5rem;
		}
	}

	ol,
	ul {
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

	text {
		font-size: 14px;
		fill: var(--theme-dark);

		&.small {
			font-size: 12px;
		}
		&.bold {
			font-weight: bold;
		}
		&.accent {
			fill: #c24e00; // Darker than --theme-contrast to be readable as text.
		}
		&.number {
			font-size: 13px;
			font-weight: bold;
			fill: white;
		}
	}

	polyline,
	line {
		fill: none;
		stroke-width: 2.5;
		stroke-linejoin: round;
		stroke-linecap: round;
	}

	.route {
		stroke: var(--theme-dark);
	}

	.vertex {
		fill: var(--theme-contrast);
		stroke: white;
		stroke-width: 2;
	}

	.added {
		fill: white;
		stroke: var(--theme-dark);
		stroke-width: 2;
	}

	.centre {
		fill: var(--theme-dark);
	}

	.cell {
		fill: var(--theme-light);
		stroke: white;

		&.faint {
			fill-opacity: 0.25;
			stroke: var(--theme-light);
		}
	}

	.box {
		fill: var(--theme-light);
		fill-opacity: 0.25;
		stroke: var(--theme-light);
		stroke-width: 2;
	}

	.guide {
		stroke: var(--theme-light);
		stroke-width: 2;
		stroke-dasharray: 4 5;

		&.strong {
			stroke: var(--theme-dark);
		}
	}

	.step {
		fill: var(--theme-dark);

		&.result {
			fill: #c24e00;
		}
	}

	.axis {
		stroke: var(--theme-dark);
		stroke-width: 1;
	}

	.nearest,
	.fall {
		stroke: var(--theme-light);
	}

	.smooth,
	.rise {
		stroke: var(--theme-contrast);
		stroke-width: 4;
	}
</style>
