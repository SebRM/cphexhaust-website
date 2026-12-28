<script lang="ts">
	import type { Snippet } from 'svelte';
	import TopNavigation from '#lib/components/admin/large/TopNavigation.svelte';
	import Title from '#lib/components/admin/ui/Title.svelte';
	import { page } from '$app/state';

	const currentPage = $derived(page.url.pathname);

	const links = ['/admin/ruter', '/admin/ruter/kort', '/admin/ruter/punkter', '/admin/ruter/layouts'/*, '/admin/ruter/indstillinger'*/];

	let { children }: { children: Snippet } = $props();
</script>

{#if links.includes(currentPage)}
	<Title>Redigér ruter og tilhørende data</Title>

	<div style="height: 0.5rem;"></div>

	<TopNavigation {links} pageNames={['Ruter', 'Kort', 'Punkter', 'Layouts'/*, 'Indstillinger'*/]} />
{/if}

{@render children()}
