<script lang="ts">
	interface Props {
		label?: string;
		indepth?: string;
		value: boolean;
	}

	let { label, indepth = '', value = $bindable() }: Props = $props();
</script>

<label class="checkbox-field">
	{#if label}
		<span><b>{label}</b></span>
	{/if}

	<label class="checkbox-input">
		<input type="checkbox" bind:checked={value} />
		<span>{indepth}</span>
	</label>
</label>

<style lang="scss">
	label.checkbox-field {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;

		.checkbox-input {
			height: 2rem;
			display: flex;
			flex-flow: row nowrap;
			align-items: center;
			gap: 0.5rem;
			position: relative;

			input {
				height: 1.5rem;
				width: 1.5rem;
				cursor: pointer;

				&:checked {
					accent-color: var(--theme-dark);
				}
			}
		}
	}
</style>
