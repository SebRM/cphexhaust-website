<script lang="ts">
	import type { MapLayer } from '#lib/types/maps.js';
	import type { OpenedMapFile } from '#lib/functions/maps/mapFile.ts';
	import type { SymbolSummary } from '#lib/functions/maps/mapDrawing.ts';

	import { onDestroy } from 'svelte';
	import { queueUpload } from '#lib/functions/fileUpload.ts';
	import { formatFileSize } from '#lib/functions/filenames.ts';
	import { getMapSource } from '#lib/functions/maps/getMapSource.ts';
	import { getMaxZoom, MAX_TILES, MIN_ZOOM, openMapFile } from '#lib/functions/maps/mapFile.ts';
	import { addLocalPmtiles } from '#lib/functions/maps/pmtilesProtocol.ts';
	import {
		countTiles,
		getTileBlocks,
		isValidBounds,
		SHOWN_TILE_SIZE,
		type Bounds
	} from '#lib/functions/maps/tileGrid.ts';
	import BoundsField from '#lib/components/admin/ui/BoundsField.svelte';
	import Button from '#lib/components/admin/ui/Button.svelte';

	interface Props {
		map: MapLayer;
	}

	let { map = $bindable() }: Props = $props();

	let input: HTMLInputElement;

	let status: 'idle' | 'opening' | 'drawing' = $state('idle');
	let progress = $state(0);
	let error = $state('');

	let opened: OpenedMapFile | undefined = $state.raw();
	let symbols: (SymbolSummary & { included: boolean })[] = $state([]);
	let area: Bounds | undefined = $state();
	let areaVersion = $state(0); // The field only shows a new value when it is created again.

	// The file that was drawn, until it has been uploaded.
	let localTiles: { address: string; tiles: string } | undefined = $state.raw();

	let excludedSymbols = $derived(symbols.filter(({ included }) => !included).map(({ id }) => id));
	let maxZoom = $derived(opened ? getMaxZoom(opened.summary.scale) : 0);
	let tileCount = $derived(opened && isValidBounds(area) ? countTiles(getTileBlocks(area, MIN_ZOOM, maxZoom)) : 0);

	let previewSource = $derived.by(() => {
		const source = getMapSource(map);
		return localTiles && localTiles.address === map.tileFile?.address
			? { ...source, tiles: [localTiles.tiles] }
			: source;
	});

	const close = () => {
		opened?.close();
		opened = undefined;
	};
	onDestroy(close);

	// Course overprint, layout and other things that are not part of the map itself have these numbers in the
	// international standards for orienteering maps.
	const isPartOfMap = ({ code }: SymbolSummary) => !(parseFloat(code) >= 700);

	const setArea = (bounds: Bounds | undefined) => {
		area = bounds;
		areaVersion++;
	};

	const run = async (newStatus: typeof status, action: () => Promise<void>) => {
		status = newStatus;
		error = '';
		try {
			await action();
		} catch (e) {
			console.error(e);
			error = e instanceof Error ? e.message : String(e);
		} finally {
			status = 'idle';
		}
	};

	const open = () => {
		const file = input.files?.item(0);
		if (!file) return;
		input.value = ''; // Otherwise nothing happens if the same file is chosen again.

		return run('opening', async () => {
			close();
			opened = await openMapFile(file);
			symbols = opened.summary.symbols.map((symbol) => ({ ...symbol, included: isPartOfMap(symbol) }));

			// The same area as before is most likely wanted when the map is replaced by a newer version.
			const previous = $state.snapshot(map.source.bounds);
			setArea(isValidBounds(previous) ? previous : await opened.getBounds(excludedSymbols));
		});
	};

	const useWholeMap = () => run('opening', async () => setArea(await opened?.getBounds(excludedSymbols)));

	const draw = () =>
		run('drawing', async () => {
			const bounds = $state.snapshot(area);
			if (!opened || !isValidBounds(bounds)) throw new Error('Området er ikke gyldigt.');

			progress = 0;
			const result = await opened.createTiles(bounds, excludedSymbols, (share) => (progress = share));

			const tileFile = queueUpload(result.file, 'uploads/maps/');
			localTiles = { address: tileFile.address, tiles: addLocalPmtiles(result.file) };
			map.tileFile = tileFile;
			map.source = {
				...map.source,
				bounds,
				minzoom: result.minZoom,
				maxzoom: result.maxZoom,
				tileSize: SHOWN_TILE_SIZE
			};
		});

	const remove = () => {
		// Must not be undefined, since fields missing from the saved data are kept in the database.
		map.tileFile = { filename: '', address: '', type: '', size: 0 };
	};
</script>

<input type="file" hidden bind:this={input} onchange={open} accept=".omap,.xmap,.ocd" />

{#if map.tileFile?.address}
	<p>{map.tileFile.filename} ({formatFileSize(map.tileFile.size)})</p>
{/if}

<div class="buttons">
	<Button
		buttonColor="var(--theme-contrast)"
		textColor="var(--theme-contrast)"
		onclick={() => input.click()}
		disabled={status !== 'idle'}
	>
		<span class="material-icons-round">attach_file</span>
		{map.tileFile?.address ? 'Vælg ny kortfil' : 'Vælg kortfil'}
	</Button>
	{#if map.tileFile?.address}
		<Button buttonColor="red" textColor="red" onclick={remove} disabled={status !== 'idle'}>
			<span class="material-icons-round">delete</span> Fjern kortet
		</Button>
	{/if}
</div>

{#if status === 'opening'}
	<p>Læser kortet...</p>
{/if}

{#if opened}
	<p class="heading"><b>Symboler</b></p>
	<p class="max">
		Fjern fluebenet ved det, som ikke skal med på kortet, f.eks. logoer og signaturforklaring. Tekst og skjulte symboler
		kommer aldrig med.
	</p>
	<div class="symbols">
		{#each symbols as symbol (symbol.id)}
			<label>
				<input type="checkbox" bind:checked={symbol.included} disabled={status !== 'idle'} />
				<span class="code">{symbol.code}</span>
				<span>{symbol.name}</span>
				<span class="count">{symbol.count} stk.</span>
			</label>
		{/each}
	</div>

	<div class="area">
		{#key areaVersion}
			<BoundsField label="Område" bind:bounds={area} />
		{/key}
		<Button
			buttonColor="var(--theme-contrast)"
			textColor="var(--theme-contrast)"
			onclick={useWholeMap}
			disabled={status !== 'idle'}
		>
			Brug hele kortet
		</Button>
	</div>
	<p>
		{#if !isValidBounds(area)}
			Området er ikke gyldigt.
		{:else if tileCount > MAX_TILES}
			Området er for stort. Vælg et mindre område.
		{:else}
			Vest, syd, øst og nord i decimalgrader. Kortet bliver til {tileCount.toLocaleString('da-DK')} tiles.
		{/if}
	</p>

	<Button
		buttonColor="var(--theme-contrast)"
		textColor="var(--theme-contrast)"
		onclick={draw}
		disabled={status !== 'idle' || !tileCount || tileCount > MAX_TILES}
	>
		<span class="material-icons-round">brush</span>
		&nbsp; {status === 'drawing' ? `Tegner... ${Math.round(progress * 100)} %` : 'Tegn kortet'}
	</Button>
{/if}

{#if error}
	<p class="error" role="alert">{error}</p>
{/if}

{#if map.tileFile?.address}
	<p class="heading"><b>Forhåndsvisning</b></p>
	{#if localTiles?.address === map.tileFile.address}
		<p>Husk at gemme, når kortet ser rigtigt ud.</p>
	{/if}
	{#key previewSource.tiles[0]}
		<!-- Loaded separately, because MapLibre is large. -->
		{#await import('./MapPreview.svelte') then { default: MapPreview }}
			<MapPreview source={previewSource} />
		{/await}
	{/key}
{/if}

<style lang="scss">
	.max {
		max-width: 40rem;
	}

	.buttons,
	.area {
		display: flex;
		flex-flow: row wrap;
		align-items: end;
		gap: 1rem;
	}

	.area {
		margin-top: 2rem;
	}

	.heading {
		margin: 2rem 0 0.5rem;
		color: black; // Same as the labels of fields
	}

	.symbols {
		max-width: 40rem;
		max-height: 20rem;
		overflow-y: auto;
		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
		padding: 0.5rem;

		label {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			padding: 0.125rem 0;
			cursor: pointer;
		}

		input {
			flex-shrink: 0;
			accent-color: var(--theme-dark);
		}

		.code {
			flex-shrink: 0;
			width: 4rem;
		}

		.count {
			flex-shrink: 0;
			margin-left: auto;
			color: gray;
		}
	}

	.error {
		color: red;
	}
</style>
