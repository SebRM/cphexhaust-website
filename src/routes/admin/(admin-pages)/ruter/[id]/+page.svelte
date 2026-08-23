<script lang="ts">
	import type { PageServerData } from './$types';

	import { saveData } from '$lib/functions/saveData';
	import { createEditSession } from '$lib/functions/createEditSession.svelte';

	let { data }: { data: PageServerData } = $props();

	const edit = createEditSession(
		// svelte-ignore state_referenced_locally
		data,
		async (d) => {
			await saveData(`/admin/api/ruter/${d.id}`, $state.snapshot(d.course));
		}
	);

	let course = $derived(edit.data.course);
</script>
