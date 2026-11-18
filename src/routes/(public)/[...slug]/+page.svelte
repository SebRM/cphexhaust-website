<script lang="ts">
	import Content from '#lib/components/public/blocks/Content.svelte';
	import type { PageServerData } from './$types';

	let { data }: { data: PageServerData } = $props();
</script>

<svelte:head>
	{#if data.slug === '/'}
		<title>CPH Exhaust Trail</title>
	{:else}
		<title>{data.title} • CPH Exhaust Trail</title>
	{/if}
</svelte:head>

{#each data.content as block}
	<Content {block} />
{/each}

<style lang="scss">
</style>
