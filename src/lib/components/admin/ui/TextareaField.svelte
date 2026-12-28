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

	<!-- The hidden copy of the text has the same size as the field needs, so all lines are visible. -->
	<span class="field">
		<span class="copy" aria-hidden="true">{(value || placeholder || '') + ' '}</span>
		<textarea rows="1" bind:value {placeholder}></textarea>
	</span>
</label>

<style lang="scss">
	label {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
		max-width: 100%;

		.field {
			display: grid;
			width: calc(3 * (175px + 2px + 1rem) + 2 * 2rem); // Three text fields and the gaps between them
			max-width: 100%;
		}

		.copy,
		textarea {
			grid-area: 1 / 1; // On top of each other
			box-sizing: border-box;
			min-width: 0;
			padding: 0.35rem 0.5rem;
			line-height: 1.3rem;
			border: 1px solid var(--theme-light);
			border-radius: 0.3rem;
		}

		.copy {
			visibility: hidden;
			min-height: calc(2rem + 2px); // The same as a text field, including its border
			white-space: pre-wrap;
			overflow-wrap: break-word;
		}

		textarea {
			min-height: 100%; // Can be made larger, but never smaller than the text
			overflow: hidden;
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
