<script lang="ts">
	import type { Snippet } from 'svelte';

	let { children }: { children: Snippet } = $props();
</script>

<svelte:head>
	<!-- Used on error pages. All other pages replace it with their own. -->
	<title>CPH Exhaust Trail</title>
</svelte:head>

{@render children()}
