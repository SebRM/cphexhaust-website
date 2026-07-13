<script lang="ts">
	import type { LayoutData } from '../$types';

	interface Props {
		data: LayoutData;
	}

	let { data }: Props = $props();
</script>

<h1>Generelt</h1>

<p>{data}</p>
