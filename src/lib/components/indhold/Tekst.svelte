<script lang="ts">
	import EdJsParser from '../EdJsParser.svelte';

	interface Props {
		data: {
			time: number;
			blocks: { type: string; data: object }[];
			version: string;
		};
	}

	let { data }: Props = $props();
</script>

<EdJsParser {data} />
