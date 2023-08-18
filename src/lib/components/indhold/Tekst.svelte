<script lang="ts">
	import EdJsParser from '../EdJsParser.svelte';

	export let data: {
		time: number;
		blocks: { type: string; data: object }[];
		version: string;
	};
</script>

<EdJsParser {data} />
