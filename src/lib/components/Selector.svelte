<script lang="ts">
	export let onclick: () => void;
	export let id: number;
	export let selected: number;
</script>

<button on:click={onclick} class:selected={selected === id}>
	<slot />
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
