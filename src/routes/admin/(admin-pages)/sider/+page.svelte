<script lang="ts">
	import Title from '$lib/components/admin/ui/Title.svelte';
	import List from '$lib/components/admin/large/List.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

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

<List
	headings={['Titel', 'URL', 'Navigation']}
	widths={[10, 10, 4.5]}
	listItems={data.listItems}
	deleteListItem={deletePage}
	setItemOrder={setPageOrder}
	duplicateListItem={duplicatePage}
	createListItem={() => duplicatePage('new')}
/>
