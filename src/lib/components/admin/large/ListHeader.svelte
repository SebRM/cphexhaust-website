<script lang="ts">
	interface Props {
		headings: string[];
	}

	let { headings }: Props = $props();
</script>

<div class="list-header">
	{#each headings as heading, i}
		<span title={heading} class="heading"><b>{heading}</b></span>
	{/each}
	<span class="empty"></span>
</div>

<style lang="scss">
	.list-header {
		height: 2rem;
		padding: 0.5rem;
		align-items: end;
		display: grid;
		grid-template-columns: subgrid;
		grid-column: 1 / -1;

		border-bottom: 1px solid var(--theme-light);
	}

	.heading {
		min-width: 2rem;
		overflow: hidden;
		white-space: nowrap;
		text-overflow: ellipsis;
	}
</style>
