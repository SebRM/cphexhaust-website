<!-- Lets the user design a page by placing elements on top of a map. -->
<script lang="ts">
	import type { Box, Layout, LayoutElement, PolygonElement } from '#lib/types/layouts.js';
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
		getEdgeLines,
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
	import {
		getBox,
		getElementBox,
		getMapPoints,
		getPagePoints,
		movePoints,
		type XY
	} from '#lib/functions/layouts/polygon.ts';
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
	const CLOSE_PIXELS = 10; // How near the first corner a click finishes a polygon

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
	let tool: 'select' | 'map' | 'polygon' = $state('select');
	let corner: { id: string; index: number } | undefined = $state.raw(); // The last corner of a polygon that was used
	let selectedCorner = $derived(corner && corner.id === selectedId ? corner.index : undefined);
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

	// Positions on the page that elements can snap to. The shapes of polygons are too irregular for that.
	const getOtherBoxes = (except?: string) =>
		$state.snapshot(layout.elements).filter((other) => other.type !== 'polygon' && other.id !== except) as Box[];

	const startDraggingPolygon = (event: PointerEvent, element: PolygonElement) => {
		selectedId = element.id;
		corner = undefined;
		const points = getPagePoints(element, layout);
		const start = getBox(points);
		const lines = getSnapLines(page, getOtherBoxes());

		drag(event, (dx, dy, { altKey }) => {
			const result = moveBox(start, dx, dy, lines, altKey ? 0 : SNAP_PIXELS * getMmPerPixel());
			element.points = getMapPoints(movePoints(points, result.box.x - start.x, result.box.y - start.y), layout);
			guides = result.guides;
		});
	};

	// Corners are kept on the page, since they couldn't be reached outside it.
	const placeCorner = ([x, y]: XY, dx: number, dy: number, altKey: boolean) => {
		const lines = getEdgeLines(page, getOtherBoxes());
		const result = moveBox({ x, y, width: 0, height: 0 }, dx, dy, lines, altKey ? 0 : SNAP_PIXELS * getMmPerPixel());
		return {
			point: [Math.min(Math.max(result.box.x, 0), page.width), Math.min(Math.max(result.box.y, 0), page.height)] as XY,
			guides: result.guides
		};
	};

	const startDraggingCorner = (event: PointerEvent, element: PolygonElement, index: number) => {
		corner = { id: element.id, index };
		const start = getPagePoints(element, layout)[index];
		drag(event, (dx, dy, { altKey }) => {
			const placed = placeCorner(start, dx, dy, altKey);
			[element.points[index]] = getMapPoints([placed.point], layout);
			guides = placed.guides;
		});
	};

	// The small handles between the corners add a new corner.
	const startAddingCorner = (event: PointerEvent, element: PolygonElement, index: number, position: XY) => {
		element.points.splice(index, 0, ...getMapPoints([position], layout));
		startDraggingCorner(event, element, index);
	};

	const removeCorner = () => {
		if (selected?.type !== 'polygon' || selectedCorner === undefined || selected.points.length <= 3) return;
		selected.points.splice(selectedCorner, 1);
		corner = undefined;
	};

	// A polygon that is being drawn, in mm. It isn't added to the layout before it is finished.
	let drawing: XY[] = $state.raw([]);
	let pointer: XY | undefined = $state.raw();

	const setTool = (value: typeof tool) => {
		tool = value;
		selectedId = undefined;
		drawing = [];
		pointer = undefined;
		guides = {};
	};
	const startDrawing = () => {
		setTool('polygon');
		svg?.focus({ preventScroll: true }); // For the keys
	};

	const getPlace = (event: MouseEvent) => {
		const { left, top } = svg!.getBoundingClientRect();
		const mmPerPixel = getMmPerPixel();
		return placeCorner([(event.clientX - left) * mmPerPixel, (event.clientY - top) * mmPerPixel], 0, 0, event.altKey);
	};
	const isNear = ([x, y]: XY, other: XY | undefined, pixels: number) =>
		Boolean(other && Math.hypot(x - other[0], y - other[1]) <= pixels * getMmPerPixel());

	const addCorner = (event: PointerEvent) => {
		if (event.button || !event.isPrimary) return;
		const { point } = getPlace(event);
		if (drawing.length >= 3 && isNear(point, drawing[0], CLOSE_PIXELS)) return finishDrawing();
		if (isNear(point, drawing.at(-1), 2)) return; // The second click of a double click
		drawing = [...drawing, point];
	};
	const followPointer = (event: PointerEvent) => {
		if (tool !== 'polygon') return;
		const place = getPlace(event);
		pointer = place.point;
		guides = place.guides;
	};
	const finishDrawing = () => {
		if (drawing.length < 3) return;
		const points = getMapPoints(drawing, layout);
		setTool('select');
		add({ id: createElementId(), type: 'polygon', color: '#ffffff', points });
	};

	const startDragging = (
		event: PointerEvent,
		element: Exclude<LayoutElement, PolygonElement>,
		handle?: ResizeHandle
	) => {
		selectedId = element.id;
		const { x, y, width, height } = element;
		const start = { x: x || 0, y: y || 0, width: width || 0, height: height || 0 };
		const lines = getSnapLines(page, getOtherBoxes(element.id));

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

	const cursors = { select: 'default', map: 'move', polygon: 'crosshair' };

	const directions: Record<string, [x: number, y: number]> = {
		ArrowLeft: [-1, 0],
		ArrowRight: [1, 0],
		ArrowUp: [0, -1],
		ArrowDown: [0, 1]
	};
	const handleKey = (event: KeyboardEvent) => {
		if (tool === 'polygon') {
			if (event.key === 'Enter') finishDrawing();
			else if (event.key === 'Escape') setTool('select');
			else if (event.key === 'Backspace' || event.key === 'Delete') drawing = drawing.slice(0, -1);
			else return;
			return event.preventDefault();
		}
		if (!selected) return;
		if (event.key === 'Delete' || event.key === 'Backspace') selectedCorner === undefined ? remove() : removeCorner();
		else if (event.key === 'Escape') selectedId = undefined;
		else if (event.key in directions) {
			const [x, y] = directions[event.key];
			const step = event.shiftKey ? 0.1 : 1;
			if (selected.type === 'polygon') {
				const moved = getPagePoints(selected, layout).map((point, i) =>
					selectedCorner === undefined || i === selectedCorner ? movePoints([point], x * step, y * step)[0] : point
				);
				selected.points = getMapPoints(moved, layout);
			} else {
				selected.x = Math.round((selected.x + x * step) * 10) / 10;
				selected.y = Math.round((selected.y + y * step) * 10) / 10;
			}
		} else return;
		event.preventDefault();
	};

	const add = (element: LayoutElement) => {
		if (tool !== 'select') setTool('select');
		layout.elements.push(element);
		selectedId = element.id;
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
		if (copy.type === 'polygon') {
			const points = getMapPoints(movePoints(getPagePoints(copy, layout), 5, 5), layout);
			return add({ ...copy, id: createElementId(), points });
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

	const names = { polygon: 'Polygon', box: 'Boks', text: 'Tekst', image: 'Billede', legend: 'Signaturforklaring' };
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
	{@render action('open_with', 'Flyt kort', () => setTool(tool === 'map' ? 'select' : 'map'), tool === 'map')}
	{@render action('crop_square', 'Tilføj boks', addBox)}
	{@render action(
		'pentagon',
		'Tilføj polygon',
		() => (tool === 'polygon' ? setTool('select') : startDrawing()),
		tool === 'polygon'
	)}
	{@render action('title', 'Tilføj tekst', addText)}
	{@render action('image', 'Tilføj billede', () => imageInput.click())}
	{@render action('format_list_bulleted', 'Tilføj signaturforklaring', addLegend)}
</div>

<div class="editor" style:--page-ratio={page.width / page.height}>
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
			onpointerdown={(event) => {
				if (tool === 'map') startMovingMap(event);
				else if (tool === 'polygon') addCorner(event);
				else selectedId = undefined;
			}}
			onpointermove={followPointer}
			ondblclick={() => tool === 'polygon' && finishDrawing()}
			style="touch-action: {tool === 'select' ? 'auto' : 'none'}; cursor: {cursors[tool]}; outline: none"
		>
			{#if tool === 'polygon' && drawing.length}
				<polygon class="drawing" points={[...drawing, ...(pointer ? [pointer] : [])].join(' ')} />
				{#each drawing as [x, y], i}
					<circle
						class={['handle', 'corner', { first: !i && drawing.length >= 3 }]}
						cx={x}
						cy={y}
						r={!i && drawing.length >= 3 ? 1.6 : 0.9}
					/>
				{/each}
			{/if}

			{#if tool === 'select'}
				{#each layout.elements as element (element.id)}
					{#if element.type === 'polygon'}
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<polygon
							class={['element', { selected: element.id === selectedId }]}
							points={getPagePoints(element, layout).join(' ')}
							onpointerdown={(event) => startDraggingPolygon(event, element)}
						/>
					{:else}
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<rect
							class={['element', { selected: element.id === selectedId }]}
							x={element.x || 0}
							y={element.y || 0}
							width={element.width || 0}
							height={element.height || 0}
							onpointerdown={(event) => startDragging(event, element)}
						/>
					{/if}
				{/each}

				{#if selected?.type === 'polygon'}
					{const points = $derived(getPagePoints(selected, layout))}
					{#each points as [x, y], i}
						{const [nextX, nextY] = $derived(points[(i + 1) % points.length])}
						{const middle = $derived([(x + nextX) / 2, (y + nextY) / 2] as XY)}
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<circle
							class="handle corner new"
							cx={middle[0]}
							cy={middle[1]}
							r="0.8"
							onpointerdown={(event) =>
								selected?.type === 'polygon' && startAddingCorner(event, selected, i + 1, middle)}
						/>
					{/each}
					{#each points as [x, y], i}
						<!-- svelte-ignore a11y_no_static_element_interactions -->
						<circle
							class={['handle', 'corner', { selected: i === selectedCorner }]}
							cx={x}
							cy={y}
							r="1.25"
							onpointerdown={(event) => selected?.type === 'polygon' && startDraggingCorner(event, selected, i)}
						/>
					{/each}
				{:else if selected}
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
			{/if}

			{#if tool !== 'map'}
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
		{#if tool === 'polygon'}
			<p class="heading"><b>Ny polygon</b></p>
			<p>
				Klik på kortet for at placere hjørnerne. Klik på det første hjørne igen, dobbeltklik eller tryk på "Færdig" for
				at afslutte.
			</p>
			<p>Hjørnerne klæber til kanterne af siden og andre elementer. Hold Alt nede for at undgå det.</p>
			<div class="buttons">
				{@render action('check', 'Færdig', finishDrawing, drawing.length >= 3)}
				{@render action('undo', 'Fortryd hjørne', () => (drawing = drawing.slice(0, -1)))}
				{@render action('close', 'Annullér', () => setTool('select'))}
			</div>
		{/if}

		<p class="heading"><b>Elementer</b></p>
		{#if layout.elements.length}
			<!-- The element in front is first. -->
			<ul>
				{#each layout.elements.toReversed() as element (element.id)}
					<li>
						<button
							class={{ selected: element.id === selectedId }}
							aria-pressed={element.id === selectedId}
							onclick={() => (setTool('select'), (selectedId = element.id), (corner = undefined))}
						>
							<span class="name">{describe(element)}</span>
							{#if isOutsidePage(getElementBox(element, layout), layout.pageSize)}
								<span class="outside">Uden for siden</span>
							{/if}
						</button>
					</li>
				{/each}
			</ul>
		{:else}
			<p>Tilføj en boks, en polygon, tekst, et billede eller en signaturforklaring oven på kortet.</p>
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

			{#if selected.type === 'polygon'}
				<p>
					Træk i et hjørne for at flytte det, eller i et af de små punkter mellem hjørnerne for at tilføje et nyt.
					Polygonen følger kortet, hvis du flytter kortet eller ændrer målestokken.
				</p>
				{#if selectedCorner !== undefined && selected.points.length > 3}
					<div class="buttons">{@render action('remove_circle_outline', 'Slet hjørnet', removeCorner)}</div>
				{/if}
			{:else}
				<div class="numbers">
					<NumberField label="Fra venstre (mm)" bind:value={selected.x} />
					<NumberField label="Fra toppen (mm)" bind:value={selected.y} />
					<NumberField label="Bredde (mm)" bind:value={selected.width} />
					<NumberField label="Højde (mm)" bind:value={selected.height} />
				</div>
			{/if}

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

	// The page is as large as the window allows, and doesn't depend on what is in the panel next to it.
	.editor {
		--page-max-height: calc(100vh - 9rem); // The bar at the top and the buttons above the page take up the rest.
		display: flex;
		gap: 1.5rem;
		margin-top: 1rem;
		width: calc(100vw - 16rem); // The menu and the space around the page take up the rest.
	}

	.page {
		flex: 0 1 calc(var(--page-max-height) * var(--page-ratio));
		min-width: 0;
	}

	.panel {
		flex: 0 0 20rem;
		box-sizing: border-box;
		min-height: 24rem;
		padding: 0 0.25rem; // Leaves room for focus outlines
		contain: size; // As tall as the page, and scrolls when it contains more
		overflow-y: auto;
		scrollbar-gutter: stable;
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

	.drawing {
		fill: rgba(255, 255, 255, 0.6);
		stroke: var(--theme-contrast);
		stroke-width: 2px;
		vector-effect: non-scaling-stroke;
		pointer-events: none;
	}

	.handle {
		fill: white;
		stroke: var(--theme-contrast);
		stroke-width: 2px;
		vector-effect: non-scaling-stroke;
		touch-action: none;

		&.corner {
			cursor: move;
		}
		&.selected,
		&.first {
			fill: var(--theme-contrast);
		}
		&.new {
			cursor: copy;
			stroke-width: 1px;
			opacity: 0.8;
		}
	}
	.drawing ~ .handle {
		pointer-events: none;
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
		.page {
			flex: none;
		}
		.panel {
			flex: none;
			contain: none;
			overflow: visible;
			min-height: 45rem; // Otherwise the page would move when less is shown in the panel.
		}
	}
</style>
