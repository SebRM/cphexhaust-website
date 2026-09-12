<script lang="ts">
	interface Props {
		label?: string;
		bounds?: [number, number, number, number];
	}

	let { label, bounds = $bindable() }: Props = $props();

	let value = $state(bounds?.toString());

	$effect(() => {
		if (value) {
			bounds = value
				.split(',')
				.slice(0, 4)
				.map((str: string) => Number(str.trim())) as [number, number, number, number];
		}
	});
</script>

<label>
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<input bind:value />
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
		}
	}
</style>
