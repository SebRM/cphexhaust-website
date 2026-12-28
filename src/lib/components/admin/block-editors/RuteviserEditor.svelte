<script lang="ts">
	import type { RuteviserBlock } from '#lib/types/blocks.js';
	import type { Edition } from '#lib/types/editions.js';

	import { onMount } from 'svelte';
	import MultiSelectField from '#lib/components/admin/ui/MultiSelectField.svelte';
	import { getEditionOptions } from '#lib/functions/editions.ts';
	import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';

	let { block = $bindable() }: { block: RuteviserBlock } = $props();

	let editions: Edition[] = $state.raw([]);
	let status: 'loading' | 'ready' | 'failed' = $state('loading');

	onMount(async () => {
		try {
			editions = await getOrderedDocuments<Edition>('editions', ['name']);
			status = 'ready';
		} catch (error) {
			console.error('Could not load the editions:', error);
			status = 'failed';
		}
	});
</script>

{#if status === 'ready'}
	<MultiSelectField
		label="Vis udgaver"
		options={getEditionOptions(editions)}
		bind:values={block.visibleEditionIds}
		emptyText="Ingen"
	/>
{:else if status === 'loading'}
	<p>Henter udgaver...</p>
{:else}
	<p role="alert">Udgaverne kunne ikke hentes. Genindlæs siden for at prøve igen.</p>
{/if}

<p>
	Besøgende kan vælge mellem de udgaver, der er valgt her og har beregnede ruter. Den aktive udgave vises først, eller
	ellers den nyeste. Udgaver og deres område redigeres under <a href="/admin/generelt">Generelt</a>.
</p>

<style lang="scss">
	p {
		margin-top: 1rem;
		max-width: 40rem;
	}
</style>
