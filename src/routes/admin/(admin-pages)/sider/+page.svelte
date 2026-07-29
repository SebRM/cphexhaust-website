<script lang="ts">
	import Title from '$lib/components/admin/ui/Title.svelte';
	import List from '$lib/components/admin/large/List.svelte';
	import type { PageData } from './$types';
	import { goto } from '$app/navigation';

	let { data }: { data: PageData } = $props();

	// Create local state copy of received list items to keep list reactive.
	// svelte-ignore state_referenced_locally
	let listItems = $state($state.snapshot(data.listItems));

	const deletePage = async (id: string) => {
		const response = await fetch(`/admin/api/sider/${id}`, {
			method: 'DELETE'
		});

		if (!response.ok) {
			throw new Error('Failed to delete page');
		}
	};

	const setPageOrder = async (id: string, order: number) => {
		const response = await fetch(`/admin/api/sider/${id}`, {
			method: 'PATCH',
			headers: {
				'Content-Type': 'application/json'
			},
			body: JSON.stringify({ order })
		});

		if (!response.ok) {
			throw new Error('Failed to update page order');
		}
	};

	const duplicatePage = async (id: string) => {
		const response = await fetch(`/admin/api/sider/${id}`, {
			method: 'POST'
		});

		if (!response.ok) {
			throw new Error('Failed to duplicate page');
		}

		return await response.json();
	};
</script>

<Title>Redigér sider</Title>

<div class="spacer"></div>

<List
	bind:listItems
	headings={['Titel', 'URL', 'Navigation']}
	displayKeys={['title', 'slug', 'nav']}
	widths={[10, 10, 4.5]}
	deleteListItem={deletePage}
	setItemOrder={setPageOrder}
	duplicateListItem={duplicatePage}
	createListItem={() => duplicatePage('new')}
	editListItem={(i: number) => goto('/admin/sider/' + listItems[i].id)}
/>

<style lang="scss">
	.spacer {
		height: 0.5rem;
	}
</style>
