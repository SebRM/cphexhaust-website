<script lang="ts">
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import type { PageData } from './$types';
	import OrderedCollectionList from '#lib/components/admin/large/OrderedCollectionList.svelte';

	let { data }: { data: PageData } = $props();

	// Create local state copy of received list items to keep list reactive.
	// svelte-ignore state_referenced_locally
	let listItems = $state($state.snapshot(data.listItems));
</script>

<Subtitle>Layouts</Subtitle>

<OrderedCollectionList
	bind:listItems
	headings={['Navn', 'Størrelse', 'Målestok']}
	displayKeys={['name', 'sizeText', 'scaleText']}
	collection="layouts"
/>
