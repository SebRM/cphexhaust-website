<script lang="ts">
	interface Props {
		headings: string[];
		widths: number[];
	}

	let { headings, widths }: Props = $props();
</script>

<div class="list-header">
	{#each headings as heading, i}
		<span style={`width: ${widths[i]}rem`} class="heading"><b>{heading}</b></span>
	{/each}
</div>

<style lang="scss">
	.list-header {
		height: 2rem;
		display: flex;
		flex-flow: row nowrap;
		align-items: end;
		gap: 2rem;
		padding: 0.5rem;

		border-bottom: 1px solid var(--theme-light);
	}
</style>
