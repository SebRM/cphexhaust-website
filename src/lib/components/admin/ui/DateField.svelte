<script lang="ts">
	interface Props {
		label?: string;
		value: string;
	}

	let { label, value = $bindable() }: Props = $props();
</script>

<label>
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<input type="date" bind:value />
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
			width: 10.75rem;

			&:active,
			&:focus {
				border-color: var(--theme-dark);
				outline: 1px solid var(--theme-dark);
			}
		}
	}
</style>
