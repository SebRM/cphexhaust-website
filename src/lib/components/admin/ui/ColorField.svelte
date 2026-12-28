<script lang="ts">
	interface Props {
		label?: string;
		value?: string; // F.eks. '#ff6600'
	}

	let { label, value = $bindable() }: Props = $props();
</script>

<label>
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<input type="color" bind:value />
</label>

<style lang="scss">
	label {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;

		input {
			box-sizing: content-box;
			border: 1px solid var(--theme-light);
			border-radius: 0.3rem;
			padding: 0 0.25rem;
			height: 2rem;
			width: 3rem;
			background-color: white;
			cursor: pointer;

			&:active,
			&:focus {
				border-color: var(--theme-dark);
				outline: 1px solid var(--theme-dark);
			}
		}
	}
</style>
