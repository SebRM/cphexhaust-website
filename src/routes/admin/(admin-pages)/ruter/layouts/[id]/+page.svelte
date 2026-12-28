<script lang="ts">
	import type { PageServerData } from './$types';

	import { saveData } from '#lib/functions/saveData.ts';
	import { createEditSession } from '#lib/functions/createEditSession.svelte.ts';
	import EditPageTopBar from '#lib/components/admin/large/EditPageTopBar.svelte';
	import LayoutEditor from '#lib/components/admin/large/LayoutEditor.svelte';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		data,
		async (d) => {
			await saveData(`/admin/api/layouts/${d.id}`, $state.snapshot(d.layout));
		}
	);
</script>

<EditPageTopBar {...edit} title="Redigér layout" backLink="/admin/ruter/layouts" id={edit.data.id} />

<LayoutEditor bind:layout={edit.data.layout} />
