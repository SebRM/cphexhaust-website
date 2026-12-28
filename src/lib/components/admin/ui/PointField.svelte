<script lang="ts">
	import { formatPosition, isValidPosition } from '#lib/functions/maps/position.ts';

	interface Props {
		label?: string;
		coordinates?: number[]; // Longitude, latitude
		icon?: string; // Address of the image that the point is shown with
	}

	let { label, coordinates = $bindable(), icon }: Props = $props();

	const id = $props.id();

	let showPopup = $state(false);
</script>

<div class="field">
	{#if label}
		<label id="{id}-label" for={id}><b>{label}</b></label>
	{/if}

	<!-- Without aria-labelledby, screen readers would only read the label and not the position. -->
	<button {id} onclick={() => (showPopup = true)} aria-labelledby={label ? `${id}-label ${id}` : undefined}>
		<span class="material-icons-round" aria-hidden="true">place</span>
		{isValidPosition(coordinates) ? formatPosition(coordinates) : 'Vælg placering...'}
	</button>
</div>

{#if showPopup}
	<!-- Loaded separately, because MapLibre is large. -->
	{#await import('#lib/components/admin/large/PointPopup.svelte') then { default: PointPopup }}
		<PointPopup bind:coordinates {icon} close={() => (showPopup = false)} />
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
