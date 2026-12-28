<script lang="ts">
	import { formatBoundsSize } from '#lib/functions/maps/bounds.ts';
	import { isValidBounds, type Bounds } from '#lib/functions/maps/tileGrid.ts';

	interface Props {
		label?: string;
		bounds?: Bounds;
	}

	let { label, bounds = $bindable() }: Props = $props();

	const id = $props.id();

	let showPopup = $state(false);
</script>

<div class="field">
	{#if label}
		<label id="{id}-label" for={id}><b>{label}</b></label>
	{/if}

	<!-- Without aria-labelledby, screen readers would only read the label and not the size. -->
	<button {id} onclick={() => (showPopup = true)} aria-labelledby={label ? `${id}-label ${id}` : undefined}>
		<span class="material-icons-round" aria-hidden="true">crop_landscape</span>
		{isValidBounds(bounds) ? formatBoundsSize(bounds) : 'Vælg område...'}
	</button>
</div>

{#if showPopup}
	<!-- Loaded separately, because MapLibre is large. -->
	{#await import('#lib/components/admin/large/BoundsPopup.svelte') then { default: BoundsPopup }}
		<BoundsPopup bind:bounds close={() => (showPopup = false)} />
	{/await}
{/if}

<style lang="scss">
	// Same design as FileField.
	.field {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;

		button {
			box-sizing: content-box;
			border: 1px solid var(--theme-light);
			border-radius: 0.3rem;
			padding-right: 0.5rem;
			height: 2rem;
			min-width: 11.25rem; // One TextField
			align-self: start;
			cursor: pointer;
			background-color: white;
			color: black;

			display: flex;
			justify-content: left;
			align-items: center;

			&:active,
			&:focus {
				border-color: var(--theme-dark);
				outline: 1px solid var(--theme-dark);
			}
		}

		.material-icons-round {
			font-size: 1.25rem;
			margin: 0 0.25rem;
		}
	}
</style>
