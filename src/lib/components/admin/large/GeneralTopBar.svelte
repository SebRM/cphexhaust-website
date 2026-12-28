<!-- The top of all tabs under Generelt. Each tab only loads and saves its own part of the general data. -->
<script lang="ts">
	import EditPageTopBar from './EditPageTopBar.svelte';
	import TopNavigation from './TopNavigation.svelte';
	import Title from '#lib/components/admin/ui/Title.svelte';

	interface Props {
		edit?: { changesMade: boolean; save: () => Promise<void> }; // Missing if there is nothing to save
	}

	let { edit }: Props = $props();
</script>

{#if edit}
	<EditPageTopBar changesMade={edit.changesMade} save={edit.save} title="Generelt" />
{:else}
	<Title>Generelt</Title>
	<div style="height: 0.5rem;"></div>
{/if}

<TopNavigation
	links={['/admin/generelt', '/admin/generelt/sponsorer', '/admin/generelt/footer', '/admin/generelt/variable']}
	pageNames={['Generelt', 'Sponsorer', 'Footer', 'Variable']}
/>
