<script lang="ts">
	import type { Snippet } from 'svelte';
	import Menu from '$lib/components/admin/Menu.svelte';

	let { children }: { children: Snippet } = $props();
</script>

<svelte:head>
	<link href="https://fonts.googleapis.com/icon?family=Material+Icons+Round" rel="stylesheet" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@48,400,1,0"
	/>
	<title>Admin • CPH Exhaust Trail</title>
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
		height: 100vh;

		.admin-page {
			padding: 1.5rem 1.5rem 0 2rem;
			position: relative; /* Correctly positions save button on edit pages */
			min-width: 18rem;
			overflow-y: scroll;
		}
	}
</style>
