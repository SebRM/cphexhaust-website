<script lang="ts">
	interface Props {
		label?: string;
		value?: string;
		placeholder?: string;
	}

	let { label, value = $bindable(), placeholder }: Props = $props();
</script>

<label>
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<textarea rows="1" bind:value {placeholder}></textarea>
</label>

<style lang="scss">
	label {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 100%;

		textarea {
			box-sizing: border-box;
			width: calc(3 * (175px + 2px + 1rem) + 2 * 2rem); // Three text fields and the gaps between them
			max-width: 100%;
			height: calc(2rem + 2px); // The same as a text field, including its border
			min-height: calc(2rem + 2px);
			padding: 0.35rem 0.5rem;
			line-height: 1.3rem;
			border: 1px solid var(--theme-light);
			border-radius: 0.3rem;
			resize: vertical;

			&:active,
			&:focus {
				border-color: var(--theme-dark);
				outline: 1px solid var(--theme-dark);
			}

			&::placeholder {
				color: #bbb;
			}
		}
	}
</style>
