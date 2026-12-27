<script lang="ts">
	import Content from '#lib/components/public/blocks/Content.svelte';
	import { getPageUrl, SITE_URL } from '#lib/functions/getPageUrl.ts';
	import type { PageServerData } from './$types';

	let { data }: { data: PageServerData } = $props();

	const title = $derived(data.slug === '/' ? 'CPH Exhaust Trail' : `${data.title} • CPH Exhaust Trail`);
	const description = $derived(data.description?.replace(/\s+/g, ' ').trim());
	const url = $derived(getPageUrl(data.slug));
</script>

<svelte:head>
	<title>{title}</title>
	{#if description}
		<meta name="description" content={description} />
		<meta property="og:description" content={description} />
	{/if}

	<!-- Tells search engines that this is the official address, no matter which address the page was opened at. -->
	<link rel="canonical" href={url} />

	<!-- The preview shown when the page is shared on e.g. Facebook. -->
	<meta property="og:type" content="website" />
	<meta property="og:site_name" content="Copenhagen Exhaust Trail" />
	<meta property="og:locale" content="da_DK" />
	<meta property="og:title" content={title} />
	<meta property="og:url" content={url} />
	<meta property="og:image" content="{SITE_URL}/share-image.jpg" />
	<meta property="og:image:width" content="1200" />
	<meta property="og:image:height" content="630" />
	<meta name="twitter:card" content="summary_large_image" />
</svelte:head>

{#each data.content as block}
	<Content {block} />
{/each}

<style lang="scss">
</style>
