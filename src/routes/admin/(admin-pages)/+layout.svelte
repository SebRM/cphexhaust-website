<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { LayoutData } from './$types';
	import Menu from '$lib/components/admin/Menu.svelte';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();
</script>

<svelte:head>
	<link href="https://fonts.googleapis.com/icon?family=Material+Icons+Round" rel="stylesheet" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@48,400,1,0"
	/>
</svelte:head>

<div class="container">
	<Menu></Menu>

	<div class="admin-page">
		{@render children()}
	</div>
</div>

<style lang="scss">
	.container {
		display: flex;
		flex-flow: row, nowrap;
		min-width: 1024px;

		.admin-page {
			padding: 1.5rem;
		}
	}
</style>
