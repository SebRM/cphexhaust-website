<script lang="ts">
	import type { Snippet } from 'svelte';

	interface Props {
		children: Snippet;
		onclick?: () => void;
		buttonColor: string;
		textColor: string;
		solid?: boolean;
		disabled?: boolean;
	}

	// If no onclick is provided, run a void function.
	let { children, onclick = () => {}, buttonColor, textColor, solid = false, disabled = false }: Props = $props();
</script>

<button {onclick} class={{ solid }} style="--button-color: {buttonColor}; --text-color: {textColor}" {disabled}>
	{@render children?.()}
</button>

<style lang="scss">
	button {
		border: 1px solid var(--button-color);
		border-radius: 0.3rem;
		color: var(--text-color);
		background-color: white;
		padding: 0 0.5rem;
		height: 2rem;
		// Make text vertically centered in the button
		display: flex;
		flex-flow: row nowrap;
		align-items: center;

		&:hover:not(:disabled):not(.solid) {
			cursor: pointer;
			background-color: var(--text-color);
			border: 1px solid var(--text-color);
			color: white;
		}

		&.solid {
			background-color: var(--button-color);
			color: var(--text-color);

			&:hover:not(:disabled) {
				cursor: pointer;
				filter: brightness(120%);
			}
		}
	}
</style>
