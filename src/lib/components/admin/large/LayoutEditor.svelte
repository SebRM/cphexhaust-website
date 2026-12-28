<!-- Lets the user design a page by placing elements on top of a map. -->
<script lang="ts">
	import type { Layout, LayoutElement } from '#lib/types/layouts.js';
	import type { Edition } from '#lib/types/editions.js';
	import type { MapLayer } from '#lib/types/maps.js';
	import type { Point } from '#lib/types/points.js';

	import { onDestroy, onMount } from 'svelte';
	import { isInEdition } from '#lib/functions/editions.ts';
	import { queueUpload, getPendingUpload } from '#lib/functions/fileUpload.ts';
	import { getFileLink } from '#lib/functions/files.ts';
	import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';
	import { composePage, placeholders } from '#lib/functions/layouts/composePage.ts';
	import {
		changeStacking,
		createElementId,
		getSnapLines,
		moveBox,
		resizeBox,
		resizeHandles,
		type DragResult,
		type ResizeHandle
	} from '#lib/functions/layouts/editElements.ts';
	import { fontFamilies } from '#lib/functions/layouts/fonts.ts';
	import {
		getDefaultMap,
		getMapsAndPoints,
		getPageContent,
		type LayoutCourse
	} from '#lib/functions/layouts/getLayoutData.ts';
	import { createPageProjection, isOutsidePage, pageSizes } from '#lib/functions/layouts/pageProjection.ts';
	import { roundPosition } from '#lib/functions/maps/position.ts';
	import { validateFile } from '#lib/functions/validateFile.ts';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import CheckboxField from '#lib/components/admin/ui/CheckboxField.svelte';
	import ColorField from '#lib/components/admin/ui/ColorField.svelte';
	import FileField from '#lib/components/admin/ui/FileField.svelte';
	import NumberField from '#lib/components/admin/ui/NumberField.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';
	import TextareaField from '#lib/components/admin/ui/TextareaField.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';
	import PagePreview from './PagePreview.svelte';

	let { layout = $bindable() }: { layout: Layout } = $props();

	const IMAGE_FILES = '.png,.jpg,.jpeg';
	const SNAP_PIXELS = 6;

	// What the preview shows. None of it is saved in the layout.
	let courses: { course: LayoutCourse; edition?: Edition }[] = $state.raw([]);
	let maps: MapLayer[] = $state.raw([]);
	let points: Point[] = $state.raw([]);
	let editions: Edition[] = $state.raw([]);
	let selectedCourse = $state(0);
	let chosenMap: string | undefined = $state(); // Otherwise the first map of the edition
	let failed = $state(false);

	// Routes without an edition are being prepared, most likely for the newest one.
	let edition = $derived(courses[selectedCourse]?.edition ?? editions[0]);
	let map = $derived(maps.find(({ id }) => id === chosenMap) ?? getDefaultMap(maps, edition));
	let content = $derived(getPageContent(courses[selectedCourse]?.course, edition, points));
	let shapes = $derived(composePage(layout, content));

	onMount(async () => {
		try {
			const [allCourses, allEditions, mapsAndPoints] = await Promise.all([
				getOrderedDocuments<LayoutCourse>('courses', ['name', 'editionIds', 'distance', 'elevation', 'displayTrack']),
				getOrderedDocuments<Edition>('editions', ['name']),
				getMapsAndPoints()
			]);
			const calculated = allCourses.filter(({ displayTrack }) => displayTrack);
			editions = allEditions;
			courses = [
				...editions.flatMap((edition) =>
					calculated.filter((course) => isInEdition(course, edition.id)).map((course) => ({ course, edition }))
				),
				...calculated
					.filter((course) => !editions.some(({ id }) => isInEdition(course, id)))
					.map((course) => ({ course }))
			];
			({ maps, points } = mapsAndPoints);
		} catch (error) {
			console.error('Could not load the routes and maps:', error);
			failed = true;
		}
	});

	let svg: SVGSVGElement | undefined = $state();
	let selectedId: string | undefined = $state();
	let selected = $derived(layout.elements.find(({ id }) => id === selectedId));
	let isMovingMap = $state(false);
	let guides: DragResult['guides'] = $state({});

	let page = $derived(pageSizes[layout.pageSize]);

	// The number of mm on the page that one pixel on the screen is.
	const getMmPerPixel = () => page.width / (svg?.getBoundingClientRect().width || page.width);

	// Follows the pointer until it is released. The function gets the total distance in mm.
	const drag = (event: PointerEvent, move: (dx: number, dy: number, event: PointerEvent) => void) => {
		if (event.button || !event.isPrimary) return;
		event.stopPropagation();
		const mmPerPixel = getMmPerPixel();
		const controller = new AbortController();
		const { signal } = controller;
		const stop = () => {
			controller.abort();
			guides = {};
		};
		window.addEventListener(
			'pointermove',
			(current) =>
				move((current.clientX - event.clientX) * mmPerPixel, (current.clientY - event.clientY) * mmPerPixel, current),
			{ signal }
		);
		window.addEventListener('pointerup', stop, { signal });
		window.addEventListener('pointercancel', stop, { signal });
	};

	const startMovingMap = (event: PointerEvent) => {
		const { fromPage } = createPageProjection($state.snapshot(layout) as Layout);
		drag(event, (dx, dy) => {
			layout.center = roundPosition(fromPage([page.width / 2 - dx, page.height / 2 - dy]));
		});
	};

	const startDragging = (event: PointerEvent, element: LayoutElement, handle?: ResizeHandle) => {
		selectedId = element.id;
		const { x, y, width, height } = element;
		const start = { x: x || 0, y: y || 0, width: width || 0, height: height || 0 };
		const others = $state.snapshot(layout.elements.filter(({ id }) => id !== element.id)) as LayoutElement[];
		const lines = getSnapLines(page, others);

		drag(event, (dx, dy, { altKey }) => {
			const distance = altKey ? 0 : SNAP_PIXELS * getMmPerPixel();
			const result = handle
				? resizeBox(start, handle, dx, dy, lines, distance)
				: moveBox(start, dx, dy, lines, distance);
			Object.assign(element, result.box);
			guides = result.guides;
		});
	};

	const getCursor = ({ x, y }: ResizeHandle) =>
		!y ? 'ew-resize' : !x ? 'ns-resize' : x === y ? 'nwse-resize' : 'nesw-resize';

	const directions: Record<string, [x: number, y: number]> = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, -1],
		ArrowDown: [0, 1]
	};
	const handleKey = (event: KeyboardEvent) => {
		if (!selected) return;
		if (event.key === 'Delete' || event.key === 'Backspace') remove();
		else if (event.key === 'Escape') selectedId = undefined;
		else if (event.key in directions) {
			const [x, y] = directions[event.key];
			const step = event.shiftKey ? 0.1 : 1;
			selected.x = Math.round((selected.x + x * step) * 10) / 10;
			selected.y = Math.round((selected.y + y * step) * 10) / 10;
		} else return;
		event.preventDefault();
	};

	const add = (element: LayoutElement) => {
		layout.elements.push(element);
		selectedId = element.id;
		isMovingMap = false;
	};
	const createBox = (width: number, height: number) => ({
		id: createElementId(),
		x: Math.round((page.width - width) / 2),
		y: Math.round((page.height - height) / 2),
		width,
		height
	});
	const textStyle = { font: 'barlow', bold: false, color: '#000000' } as const;

	const addBox = () => add({ ...createBox(80, 40), type: 'box', color: '#ffffff' });
	const addText = () =>
		add({ ...createBox(80, 12), type: 'text', text: '{navn}', align: 'center', ...textStyle, size: 24 });
	const addLegend = () => add({ ...createBox(40, 42), type: 'legend', ...textStyle, size: 12 });

	let imageInput: HTMLInputElement;
	const addImage = () => {
		const file = imageInput.files?.item(0);
		if (!file) return;
		imageInput.value = ''; // Otherwise nothing happens if the same file is chosen again.

		const error = validateFile(file, IMAGE_FILES);
		if (error) return alert(error);
		add({ ...createBox(60, 30), type: 'image', file: queueUpload(file, 'uploads/layouts/') });
	};

	const remove = () => {
		layout.elements = layout.elements.filter(({ id }) => id !== selectedId);
		selectedId = undefined;
	};
	const duplicate = () => {
		if (!selected) return;
		const copy = $state.snapshot(selected) as LayoutElement;
		if (copy.type === 'image') {
			// Each file must only be used once, or replacing one of the images would delete the file of the other.
			const pending = getPendingUpload(copy.file.address);
			if (!pending) return alert('Gem layoutet, og tilføj billedet igen for at bruge det flere gange.');
			copy.file = queueUpload(pending, 'uploads/layouts/');
		}
		add({ ...copy, id: createElementId(), x: copy.x + 5, y: copy.y + 5 });
	};

	// Images that haven't been uploaded yet are shown from the computer of the user.
	const localImages = new Map<string, string>();
	const getImageAddress = (address: string) => {
		const element = layout.elements.find(
			(element) => element.type === 'image' && getFileLink(element.file) === address
		);
		const pending = element?.type === 'image' && getPendingUpload(element.file.address);
		if (!pending) return localImages.get(address) ?? address;
		if (!localImages.has(address)) localImages.set(address, URL.createObjectURL(pending));
		return localImages.get(address)!;
	};
	onDestroy(() => localImages.forEach((address) => URL.revokeObjectURL(address)));

	const names = { box: 'Boks', text: 'Tekst', image: 'Billede', legend: 'Signaturforklaring' };
	const describe = (element: LayoutElement) =>
		element.type === 'text'
			? element.text.split('\n')[0] || names.text
			: element.type === 'image'
				? element.file.filename || names.image
				: names[element.type];
</script>

<div class="fields">
	<TextField label="Navn" bind:value={layout.name} />
	<SelectField
		label="Størrelse"
		bind:value={layout.pageSize}
		options={Object.entries(pageSizes).map(([value, { label }]) => ({ value, label }))}
	/>
	<NumberField label="Målestok 1:" bind:value={layout.scale} />
</div>

<div class="fields">
	<SelectField
		label="Vis med rute"
		bind:value={selectedCourse}
		options={courses.map(({ course, edition }, i) => ({
			value: i,
			label: edition ? `${course.name} (${edition.name})` : course.name
		}))}
	/>
	<SelectField
		label="Vis med kort"
		bind:value={() => map?.id, (id) => (chosenMap = id as string)}
		options={maps.map(({ id, name }) => ({ value: id, label: name }))}
	/>
</div>
<p class="max">
	Ruten og kortet bruges kun til at vise, hvordan layoutet kommer til at se ud. De vælges igen, når du laver en PDF på
	en rute.
</p>

{#if failed}
	<p class="error" role="alert">Ruter og kort kunne ikke hentes. Genindlæs siden for at prøve igen.</p>
{/if}

<input type="file" hidden bind:this={imageInput} onchange={addImage} accept={IMAGE_FILES} />

{#snippet action(icon: string, label: string, onclick: () => void, solid = false)}
	<Button buttonColor="var(--theme-contrast)" textColor={solid ? 'white' : 'var(--theme-contrast)'} {solid} {onclick}>
		<span class="material-icons-round">{icon}</span>&nbsp;{label}
	</Button>
{/snippet}

<div class="buttons">
	{@render action(
		'open_with',
		'Flyt kort',
		() => ((isMovingMap = !isMovingMap), (selectedId = undefined)),
		isMovingMap
	)}
	{@render action('crop_square', 'Tilføj boks', addBox)}
	{@render action('title', 'Tilføj tekst', addText)}
	{@render action('image', 'Tilføj billede', () => imageInput.click())}
	{@render action('format_list_bulleted', 'Tilføj signaturforklaring', addLegend)}
</div>

<div class="editor">
	<div class="page">
		<PagePreview
			bind:svg
			view={layout}
			{map}
			{shapes}
			{getImageAddress}
			tabindex={0}
			role="application"
			aria-label="Siden. Flyt det valgte element med piletasterne."
			onkeydown={handleKey}
			onpointerdown={(event) => (isMovingMap ? startMovingMap(event) : (selectedId = undefined))}
			style="touch-action: {isMovingMap ? 'none' : 'auto'}; cursor: {isMovingMap ? 'move' : 'default'}; outline: none"
		>
			{#if !isMovingMap}
				{#each layout.elements as element (element.id)}
					<!-- svelte-ignore a11y_no_static_element_interactions -->
					<rect
						class={['element', { selected: element.id === selectedId }]}
						x={element.x || 0}
						y={element.y || 0}
						width={element.width || 0}
						height={element.height || 0}
						onpointerdown={(event) => startDragging(event, element)}
					/>
				{/each}

				{#if selected}
					{#each resizeHandles as handle}
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<rect
							class="handle"
							x={selected.x + (selected.width * (handle.x + 1)) / 2 - 1.25}
							y={selected.y + (selected.height * (handle.y + 1)) / 2 - 1.25}
							width="2.5"
							height="2.5"
							style:cursor={getCursor(handle)}
							onpointerdown={(event) => selected && startDragging(event, selected, handle)}
						/>
					{/each}
				{/if}

				{#if guides.x !== undefined}
					<line class="guide" x1={guides.x} x2={guides.x} y1="0" y2={page.height} />
				{/if}
				{#if guides.y !== undefined}
					<line class="guide" y1={guides.y} y2={guides.y} x1="0" x2={page.width} />
				{/if}
			{/if}
		</PagePreview>
	</div>

	<div class="panel">
		<p class="heading"><b>Elementer</b></p>
		{#if layout.elements.length}
			<!-- The element in front is first. -->
			<ul>
				{#each layout.elements.toReversed() as element (element.id)}
					<li>
						<button
							class={{ selected: element.id === selectedId }}
							aria-pressed={element.id === selectedId}
							onclick={() => ((selectedId = element.id), (isMovingMap = false))}
						>
							<span class="name">{describe(element)}</span>
							{#if isOutsidePage(element, layout.pageSize)}
								<span class="outside">Uden for siden</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p>Tilføj en boks, tekst, et billede eller en signaturforklaring oven på kortet.</p>
		{/if}

		{#if selected}
			<div class="buttons">
				{@render action(
					'flip_to_front',
					'Frem',
					() => (layout.elements = changeStacking(layout.elements, selectedId!, 1))
				)}
				{@render action(
					'flip_to_back',
					'Tilbage',
					() => (layout.elements = changeStacking(layout.elements, selectedId!, -1))
				)}
				{@render action('content_copy', 'Duplikér', duplicate)}
				{@render action('delete', 'Slet', remove)}
			</div>

			<div class="numbers">
				<NumberField label="Fra venstre (mm)" bind:value={selected.x} />
				<NumberField label="Fra toppen (mm)" bind:value={selected.y} />
				<NumberField label="Bredde (mm)" bind:value={selected.width} />
				<NumberField label="Højde (mm)" bind:value={selected.height} />
			</div>

			{#if selected.type === 'text'}
				<TextareaField label="Tekst" bind:value={selected.text} />
				<p>
					Udfyldes automatisk: {Object.keys(placeholders)
						.map((name) => `{${name}}`)
						.join(', ')}
				</p>
				<SelectField
					label="Placering"
					bind:value={selected.align}
					options={[
						{ value: 'left', label: 'Venstre' },
						{ value: 'center', label: 'Midten' },
						{ value: 'right', label: 'Højre' }
					]}
				/>
			{/if}
			{#if selected.type === 'text' || selected.type === 'legend'}
				<div class="numbers">
					<SelectField label="Skrifttype" bind:value={selected.font} options={fontFamilies} />
					<NumberField label="Skriftstørrelse" bind:value={selected.size} />
				</div>
				<CheckboxField label="Fed" bind:value={selected.bold} />
			{/if}
			{#if selected.type === 'image'}
				<FileField label="Fil" path="uploads/layouts/" accept={IMAGE_FILES} bind:file={selected.file} />
			{:else}
				<ColorField label="Farve" bind:value={selected.color} />
			{/if}
		{/if}
	</div>
</div>

<style lang="scss">
	.max {
		max-width: 40rem;
		margin: 0.5rem 0 1.5rem;
	}

	.fields {
		display: flex;
		flex-flow: row wrap;
		gap: 1rem 2rem;
		margin-bottom: 1.5rem;

		+ .max {
			margin-top: -1rem;
		}
	}

	.buttons {
		display: flex;
		flex-flow: row wrap;
		gap: 0.5rem;
	}

	.editor {
		display: flex;
		align-items: start;
		gap: 2rem;
		margin-top: 1rem;
		width: min(85rem, calc(100vw - 16rem)); // The menu and the space around the page take up the rest.
	}

	.page {
		flex: 1;
		min-width: 0;
	}

	.panel {
		flex: 0 0 19rem;
		display: flex;
		flex-flow: column nowrap;
		gap: 1rem;

		p {
			margin: 0;
		}
		.heading {
			color: black; // Same as the labels of fields
		}

		:global(input:not([type='checkbox'], [type='color'])),
		:global(textarea),
		:global(select) {
			box-sizing: border-box;
			width: 100%;
			min-width: 0;
		}
	}

	.numbers {
		display: grid;
		grid-template-columns: 1fr 1fr;
		gap: 1rem;
	}

	ul {
		margin: 0;
		padding: 0;
		list-style: none;
		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
		background: white;
		max-height: 14rem;
		overflow-y: auto;

		button {
			width: 100%;
			padding: 0.375rem 0.5rem;
			border: none;
			background: none;
			color: black;
			text-align: left;
			cursor: pointer;
			display: flex;
			gap: 0.5rem;

			&.selected {
				background: var(--theme-dark);
				color: white;
			}
		}

		.name {
			flex: 1;
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		.outside {
			flex-shrink: 0;
			color: #c00000;
		}
		.selected .outside {
			color: #ffb3b3;
		}
	}

	// The strokes are in pixels, although the page is in mm.
	.element {
		fill: transparent;
		stroke: rgba(0, 36, 72, 0.4);
		stroke-width: 1px;
		stroke-dasharray: 4 3;
		vector-effect: non-scaling-stroke;
		cursor: move;
		touch-action: none;

		&.selected {
			stroke: var(--theme-contrast);
			stroke-width: 2px;
			stroke-dasharray: none;
		}
	}

	.handle {
		fill: white;
		stroke: var(--theme-contrast);
		stroke-width: 2px;
		vector-effect: non-scaling-stroke;
		touch-action: none;
	}

	.guide {
		stroke: #e000e0;
		stroke-width: 1px;
		vector-effect: non-scaling-stroke;
		pointer-events: none;
	}

	.error {
		color: #c00000;
	}

	@media only screen and (max-width: 767px) {
		.editor {
			width: auto;
		}
	}

	@media only screen and (max-width: 1000px) {
		.editor {
			flex-flow: column nowrap;
			align-items: stretch;
		}
		.panel {
			flex: none;
		}
	}
</style>
