<script lang="ts">
	import Title from '#lib/components/admin/ui/Title.svelte';
	import type { PageData } from './$types';
	import OrderedCollectionList from '#lib/components/admin/large/OrderedCollectionList.svelte';

	let { data }: { data: PageData } = $props();

	// Create local state copy of received list items to keep list reactive.
	// svelte-ignore state_referenced_locally
	let listItems = $state($state.snapshot(data.listItems));
</script>

<Title>Redigér sider</Title>

<div class="spacer"></div>

<OrderedCollectionList
	bind:listItems
	headings={['Titel', 'URL', 'Navigation']}
	displayKeys={['title', 'slug', 'nav']}
	collection="pages"
/>

<style lang="scss">
	.spacer {
		height: 0.5rem;
	}
</style>
