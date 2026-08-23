<script lang="ts">
	import Header from '$lib/components/public/large/Header.svelte';
	import Footer from '$lib/components/public/large/Footer.svelte';
	import type { LayoutServerData } from './$types';
	import type { Snippet } from 'svelte';
	import Sponsors from '$lib/components/public/large/Sponsors.svelte';

	interface Props {
		data: LayoutServerData;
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
	<Header navigablePages={data.navigablePages} date={data.date} integrations={data.integrations} />
	<main>
		{@render children?.()}

		<Sponsors sponsors={data.sponsors} />
	</main>
	<Footer footer={data.footer} />
</div>

<style>
	.container {
		display: flex;
		flex-flow: column nowrap;

		min-height: 100vh;

		main {
			padding: 1rem 0;
			width: 100%;
			flex-grow: 1;
			background-color: white;
		}
	}

	:global(:root) {
		--page-max-width: 1000px;
	}
</style>
