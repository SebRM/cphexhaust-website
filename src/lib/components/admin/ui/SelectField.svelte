<script lang="ts">
	type Value = unknown;

	interface Props {
		label?: string;
		value: Value;
		options: { value: Value; label: string }[];
	}

	let { label, value = $bindable(), options }: Props = $props();
</script>

<label>
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<select bind:value>
		{#each options as option}
			<option value={option.value}>{option.label}</option>
		{/each}
	</select>
</label>

<style lang="scss">
	label {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;

		select {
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
