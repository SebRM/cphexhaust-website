<script lang="ts">
	interface Props {
		onclick: () => void;
		id: number;
		selected: number;
		children?: import('svelte').Snippet;
	}

	let {
		onclick,
		id,
		selected,
		children
	}: Props = $props();
</script>

<button {onclick} class:selected={selected === id}>
	{@render children?.()}
</button>

<style lang="scss">
	button {
		color: var(--text-color);
		font-size: 1rem;
		border: none;
		background-color: rgba(0, 0, 0, 0);
		padding: 0.15rem 0.3rem 0.2rem;
		cursor: pointer;

		&.selected {
			background-color: var(--theme-contrast);
			border-radius: 0.5rem;
		}
	}
</style>
