<script lang="ts">
	import type { Snippet } from 'svelte';
	import Menu from '#lib/components/admin/large/Menu.svelte';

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
		align-items: flex-start;
		--theme-background: #f8f8f8;
		background-color: var(--theme-background);

		.admin-page {
			padding: 2rem;
			position: relative; /* Correctly positions save button on edit pages */
			min-width: 18rem;
		}
	}

	:global(p) {
		margin-bottom: 0.5rem;
	}
</style>
