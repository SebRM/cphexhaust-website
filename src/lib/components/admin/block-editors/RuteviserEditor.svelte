<script lang="ts">
	import type { RuteviserBlock } from '#lib/types/blocks.js';
	import type { Course } from '#lib/types/courses.js';
	import type { MapLayer } from '#lib/types/maps.js';
	import type { Point } from '#lib/types/points.js';

	import { goto } from '$app/navigation';

	import BoundsField from '#lib/components/admin/ui/BoundsField.svelte';
	import DocumentReferenceList from '#lib/components/admin/large/DocumentReferenceList.svelte';
	import type { NestedKeyOf } from '#lib/types/NestedKeyOf.js';

	let { block = $bindable() }: { block: RuteviserBlock } = $props();

	if (!block.courseIds) block.courseIds = [];
	if (!block.mapLayerIds) block.mapLayerIds = [];
	if (!block.pointIds) block.pointIds = [];
</script>

<BoundsField label="Bounds" bind:bounds={block.bounds} />

<div class="spacing-2"></div>

<DocumentReferenceList
	bind:ids={block.courseIds}
	collection="courses"
	fields={['name', 'year', 'distance', 'elevation']}
	headings={['Navn', 'År', 'Længde', 'Stigning']}
	narrowColumns={2}
	displayKeys={['name', 'year', 'distance', 'elevation'] as NestedKeyOf<Course>[]}
	label="Ruter"
	loadingText="Henter tilgængelige ruter..."
	popupLabel="Vælg rute"
	optionLabel={(course: Course) => `${course.name} (${course.year})`}
	editDocument={(course: Course) => goto(`../ruter/${course.id}`)}
/>

<div class="spacing-2"></div>

<DocumentReferenceList
	bind:ids={block.pointIds}
	collection="points"
	fields={[]}
	headings={['Navn', 'Type']}
	displayKeys={['properties.name', 'properties.type'] as NestedKeyOf<Point>[]}
	label="Punkter"
	loadingText="Henter tilgængelige punkter..."
	popupLabel="Vælg punkt"
	optionLabel={(point: Point) => point.properties.name}
	editDocument={(point: Point) => goto(`../ruter/punkter/${point.id}`)}
/>

<div class="spacing-2"></div>

<DocumentReferenceList
	bind:ids={block.mapLayerIds}
	collection="maps"
	fields={['name', 'source']}
	headings={['Navn', 'Tiles']}
	displayKeys={['name', 'source.tiles.0'] as NestedKeyOf<MapLayer>[]}
	label="Kort"
	loadingText="Henter tilgængelige kort..."
	popupLabel="Vælg kort"
	optionLabel={(map: MapLayer) => map.name}
	editDocument={(map) => goto(`../ruter/kort/${map.id}`)}
/>

<div class="spacing-2"></div>

<p>Hvis punkter eller kort er tomme, vises alle tilgængelige punkter eller kort.</p>

<style lang="scss">
	.spacing-2 {
		height: 2rem;
	}
</style>
