<script lang="ts">
	import edjsParser from 'editorjs-html';

	export let data: {
		time: number;
		blocks: { type: string; data: object }[];
		version: string;
	};

	const parser = edjsParser();
	let htmls: string[];
	$: htmls = parser.parse(data);
</script>

{#each htmls as html}
	<!-- eslint-disable-next-line svelte/no-at-html-tags -->
	{@html html}
{/each}
