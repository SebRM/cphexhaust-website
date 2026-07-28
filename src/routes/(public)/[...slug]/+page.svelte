<script lang="ts">
	import Content from '$lib/components/public/blocks/Content.svelte';
	import type { PageServerData } from './$types';

	let { data }: { data: PageServerData } = $props();
</script>

<svelte:head>
	{#if data.slug === '/'}
		<title>Copenhagen Exhaust Trail</title>
	{:else}
		<title>{data.title} • CPH Exhaust Trail</title>
	{/if}
</svelte:head>

<main>
	{#each data.content as block}
		<Content {block} />
	{/each}
</main>

<style lang="scss">
	main {
		padding: 1rem 0;
		width: 100%;
		flex-grow: 1;
		background-color: white;
	}
</style>
