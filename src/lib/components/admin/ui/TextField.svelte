<script lang="ts">
	interface Props {
		label?: string;
		value?: string;
		placeholder?: string;
		double?: boolean;
	}

	let { label, value = $bindable(), placeholder = $bindable(), double = false }: Props = $props();
</script>

<label>
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<input class={{ double }} bind:value {placeholder} />
</label>

<style lang="scss">
	label {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;

		input {
			border: 1px solid var(--theme-light);
			border-radius: 0.3rem;
			padding: 0 0.5rem;
			height: 2rem;

			&:active,
			&:focus {
				border-color: var(--theme-dark);
				outline: 1px solid var(--theme-dark);
			}

			&::placeholder {
				color: #bbb;
			}

			&.double {
				width: calc(2 * 175px + 2px + 3rem);
			}
		}
	}

	@media only screen and (max-width: 767px) {
		label input,
		label input.double {
			box-sizing: border-box;
			height: calc(2rem + 2px);
			width: 100%;
		}
	}
</style>
