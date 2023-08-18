<script lang="ts">
	import Tekst from '$lib/components/indhold/Tekst.svelte';
	import Ruteviser from '$lib/components/specialkomponenter/Ruteviser/Ruteviser.svelte';

	import type { PageData } from './$types';

	export let data: PageData;

	const toJson = (tekst: unknown) => JSON.parse(tekst as string);
</script>

<main>
	{#each data.data[0].attributes.Indhold as i}
		{#if i.__component === 'indhold.tekst'}
			<Tekst data={toJson(i.Tekst)} />
		{:else if i.__component === 'specialkomponenter.ruteviser'}
			<Ruteviser data={i} />
		{/if}
	{/each}
</main>

<style>
	main {
		padding: 0.5rem;
		max-width: 1000px;
		width: 100%;
		margin: clamp(0.6rem, 1.2vw, 1.5rem) auto 0 auto;
		flex-grow: 1;
	}
</style>
