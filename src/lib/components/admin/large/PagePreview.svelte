<!-- Shows a page with a map and shapes, exactly like it becomes in the PDF. -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { SVGAttributes } from 'svelte/elements';
	import type { MapLayer } from '#lib/types/maps.js';

	import { onDestroy, onMount } from 'svelte';
	import type { Shape } from '#lib/functions/layouts/composePage.ts';
	import { getFontFamily, loadFonts } from '#lib/functions/layouts/fonts.ts';
	import { createPageProjection, pageSizes, type MapView } from '#lib/functions/layouts/pageProjection.ts';
	import { renderMap } from '#lib/functions/layouts/renderMap.ts';

	interface Props extends SVGAttributes<SVGSVGElement> {
		view: MapView;
		map?: Pick<MapLayer, 'source' | 'tileFile'>;
		shapes: Shape[];
		getImageAddress?: (address: string) => string; // For images that haven't been uploaded yet
		svg?: SVGSVGElement;
		children?: Snippet; // Drawn on top, in mm
	}

	let {
		view,
		map,
		shapes,
		getImageAddress = (address) => address,
		svg = $bindable(),
		children,
		...rest
	}: Props = $props();

	const PREVIEW_DPI = 150;
	const DELAY = 250; // Milliseconds. The map isn't drawn again before the user stops moving it.

	let page = $derived(pageSizes[view.pageSize]);

	// The last map that was drawn. It is moved and resized to fit until a new one is ready.
	let drawn: { address: string; view: MapView; map: unknown } | undefined = $state.raw();
	let error = $state('');
	let isLoading = $state(false);

	let placement = $derived.by(() => {
		if (!drawn) return;
		const { width, height } = pageSizes[drawn.view.pageSize];
		const old = createPageProjection(drawn.view);
		const { toPage } = createPageProjection(view);
		const [x, y] = toPage(old.fromPage([0, 0]));
		const [right, bottom] = toPage(old.fromPage([width, height]));
		return { x, y, width: right - x, height: bottom - y };
	});

	onMount(loadFonts);

	$effect(() => {
		if (!map) return;
		const wanted = { pageSize: view.pageSize, scale: view.scale, center: [...view.center] } as MapView;
		const currentMap = map;
		const controller = new AbortController();
		const { signal } = controller;

		const draw = async () => {
			isLoading = true;
			try {
				const [{ canvas }] = await renderMap(wanted, currentMap, PREVIEW_DPI, signal);
				const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9));
				if (signal.aborted) return;
				if (drawn) URL.revokeObjectURL(drawn.address);
				drawn = { address: URL.createObjectURL(blob!), view: wanted, map: currentMap };
				error = '';
			} catch (e) {
				if (signal.aborted) return;
				drawn = undefined;
				error = e instanceof Error ? e.message : String(e);
			}
			isLoading = false;
		};
		const timeout = setTimeout(draw, DELAY);

		return () => {
			clearTimeout(timeout);
			controller.abort();
		};
	});

	onDestroy(() => drawn && URL.revokeObjectURL(drawn.address));

	const toPoints = (points: [number, number][]) => points.map((point) => point.join(',')).join(' ');
	const anchors = { left: 'start', center: 'middle', right: 'end' } as const;
</script>

<div class="preview" style:max-width="calc({page.width / page.height} * var(--page-max-height, 75vh))">
	<!-- svelte-ignore a11y_no_static_element_interactions -->
	<svg bind:this={svg} viewBox="0 0 {page.width} {page.height}" {...rest}>
		{#if drawn && placement}
			<image href={drawn.address} {...placement} preserveAspectRatio="none" />
		{/if}

		{#each shapes as shape}
			{#if shape.type === 'rect'}
				<rect
					x={shape.x}
					y={shape.y}
					width={shape.width}
					height={shape.height}
					fill={shape.color}
					stroke={shape.edge?.color}
					stroke-width={shape.edge?.width}
				/>
			{:else if shape.type === 'line'}
				<polyline
					points={toPoints(shape.points)}
					fill="none"
					stroke={shape.color}
					stroke-width={shape.width}
					stroke-opacity={shape.opacity}
					stroke-linecap="round"
					stroke-linejoin="round"
				/>
			{:else if shape.type === 'polygon'}
				<polygon
					points={toPoints(shape.points)}
					fill={shape.color}
					stroke={shape.edge?.color}
					stroke-width={shape.edge?.width}
					stroke-linejoin="round"
					paint-order="stroke"
				/>
			{:else if shape.type === 'image'}
				<image
					x={shape.x}
					y={shape.y}
					width={shape.width}
					height={shape.height}
					href={getImageAddress(shape.address)}
				/>
			{:else}
				<!-- The size and font must be styles, since attributes are overridden by the global styles. -->
				<text
					x={shape.x}
					y={shape.y}
					style:font-size="{shape.size}px"
					style:font-family={getFontFamily(shape.font)}
					fill={shape.color}
					text-anchor={anchors[shape.align]}
				>
					{shape.text}
				</text>
			{/if}
		{/each}

		{@render children?.()}
	</svg>

	{#if isLoading}
		<span class="material-icons-round loading" title="Henter kort">loop</span>
	{/if}
</div>

{#if error}
	<p class="error" role="alert">{error}</p>
{/if}

<style lang="scss">
	.preview {
		position: relative;
		width: 100%;
	}

	svg {
		display: block;
		width: 100%;
		height: auto;
		overflow: hidden;
		background: white;
		box-shadow: 0 0 0.75rem rgba(0, 0, 0, 0.3);
		user-select: none;
		-webkit-user-select: none;
	}

	image,
	text,
	rect,
	polyline,
	polygon {
		pointer-events: none;
	}

	// Letters are placed like in the PDF, where they can't be moved closer together.
	text {
		font-kerning: none;
		font-variant-ligatures: none;
		white-space: pre;
	}

	.loading {
		position: absolute;
		top: 0.5rem;
		right: 0.5rem;
		padding: 0.25rem;
		border-radius: 50%;
		background: white;
		animation: rotate 1.2s linear infinite;
	}

	.error {
		margin: 0.5rem 0 0;
		color: #c00000;
	}

	@keyframes rotate {
		to {
			transform: rotate(360deg);
		}
	}
</style>
