<script lang="ts">
	import Header from '$lib/components/Header.svelte';
	import Footer from '$lib/components/Footer.svelte';
	import type { LayoutData } from './$types';
	import type { Snippet } from 'svelte';

	interface Props {
		data: LayoutData;
		children?: Snippet;
	}

	let { data, children }: Props = $props();
</script>

<svelte:head>
	<link href="https://fonts.googleapis.com/icon?family=Material+Icons+Round" rel="stylesheet" />
	<link
		rel="stylesheet"
		href="https://fonts.googleapis.com/css2?family=Material+Symbols+Rounded:opsz,wght,FILL,GRAD@48,400,1,0"
	/>
</svelte:head>

<div class="container">
	<Header data={data.headerData} />
	{@render children?.()}
	<Footer data={data.footerData} />
</div>

<style>
	.container {
		display: flex;
		flex-flow: column nowrap;

		min-height: 100vh;

		/*background-image: url(baggrund.svg);
		background-size: 500%;
		background-position: 38% 64%;*/
	}

	:global(:root) {
		--page-max-width: 1000px;
	}
</style>
