<script lang="ts">
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import type { PageData } from './$types';
	import OrderedCollectionList from '#lib/components/admin/large/OrderedCollectionList.svelte';

	let { data }: { data: PageData } = $props();

	// Create local state copy of received list items to keep list reactive.
	// svelte-ignore state_referenced_locally
	let listItems = $state($state.snapshot(data.listItems));
</script>

<Subtitle>Ruter</Subtitle>

<OrderedCollectionList
	bind:listItems
	editions={data.editions}
	headings={['Navn', 'Udgaver', 'Distance', 'Stigning']}
	narrowColumns={2}
	displayKeys={['name', 'editionsText', 'distance', 'elevation']}
	collection="courses"
/>
