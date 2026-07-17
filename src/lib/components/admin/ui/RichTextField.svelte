<script lang="ts">
	import type { RichText } from '$lib/types/blocks';

	interface Props {
		label?: string;
		richText: RichText;
	}

	let { label, richText = $bindable() }: Props = $props();
</script>

<label>
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<input bind:value={richText} />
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
