<!-- A row of buttons where exactly one is selected. The text has the same colour as its surroundings. -->
<script lang="ts">
	interface Props {
		label: string; // Describes the choice to screen readers
		options: string[];
		selected: number; // Index of the selected option
	}

	let { label, options, selected = $bindable() }: Props = $props();
</script>

<div role="group" aria-label={label}>
	{#each options as option, i (i)}
		<button type="button" aria-pressed={selected === i} onclick={() => (selected = i)}>
			<span>{option}</span>
		</button>
	{/each}
</div>

<style lang="scss">
	div {
		display: flex;
		gap: 0.5rem;

		/* Can be scrolled sideways if there isn't room for all options */
		min-width: 0;
		overflow-x: auto;
		scrollbar-width: none;
	}

	button {
		display: flex;
		align-items: center;
		flex-shrink: 0;
		color: inherit;
		border: none;
		background-color: transparent;
		cursor: pointer;

		span {
			font-size: 1rem;
			padding: 0.15rem 0.3rem 0.2rem;
			border-radius: 0.3rem;
			white-space: nowrap;
		}

		&[aria-pressed='true'] span {
			background-color: var(--theme-contrast);
		}

		/* The whole height can be tapped, but the highlight is lower. */
		@media only screen and (max-width: 650px), (pointer: coarse) {
			min-width: 2.75rem;
			min-height: 2.75rem;

			span {
				padding-top: 0.4rem;
				padding-bottom: 0.4rem;
			}
		}
	}
</style>
