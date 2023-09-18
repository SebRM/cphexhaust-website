<script lang="ts">
	import Overskrift from '$lib/components/indhold/Overskrift.svelte';
	import Tekst from '$lib/components/indhold/Tekst.svelte';
	import Forside from '$lib/components/specialkomponenter/Forside/Forside.svelte';
	import Ruteviser from '$lib/components/specialkomponenter/Ruteviser/Ruteviser.svelte';

	import type { PageData } from './$types';

	export let data: PageData;

	const toJson = (tekst: unknown) => JSON.parse(tekst as string);
</script>

<main>
	{#each data.data[0].attributes.Indhold as i}
		{#if i.__component === 'indhold.tekst'}
			<Tekst data={toJson(i.Tekst)} />
		{:else if i.__component === 'indhold.overskrift'}
			<Overskrift overskrift={i.Overskrift} />
		{:else if i.__component === 'specialkomponenter.ruteviser'}
			<Ruteviser data={i} />
		{:else if i.__component === 'specialkomponenter.forside'}
			<Forside data={i} />
		{/if}
	{/each}
</main>

<style>
	main {
		max-width: calc(1000px + 2rem);
		padding: clamp(0.6rem, 1.2vw, 1.5rem) 1rem;
		box-sizing: border-box;
		width: 100%;
		margin: 0 auto;
		flex-grow: 1;
		background-color: white;
	}
</style>
