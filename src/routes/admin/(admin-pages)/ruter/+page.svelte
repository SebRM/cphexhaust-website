<script lang="ts">
	import Title from '$lib/components/admin/ui/Title.svelte';
	import type { PageData } from './$types';
	import OrderedCollectionList from '$lib/components/admin/large/OrderedCollectionList.svelte';

	let { data }: { data: PageData } = $props();

	// Create local state copy of received list items to keep list reactive.
	// svelte-ignore state_referenced_locally
	let listItems = $state($state.snapshot(data.listItems));
</script>

<Title>Redigér ruter</Title>

<div class="spacer"></div>

<OrderedCollectionList
	bind:listItems
	headings={['Navn', 'År', 'Distance', 'Stigning', 'Aktiv?']}
	displayKeys={['name', 'year', 'distance', 'elevation', 'active']}
	collection="courses"
/>

<style lang="scss">
	.spacer {
		height: 0.5rem;
	}
</style>
