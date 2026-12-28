<script lang="ts">
	import { onMount } from 'svelte';
	import type { Snippet } from 'svelte';
	import Button from '#lib/components/admin/ui/Button.svelte';

	interface Props {
		children: Snippet;
		close: () => void;
	}

	let { children, close }: Props = $props();

	let dialog: HTMLDialogElement;

	onMount(() => {
		dialog.showModal();
	});

	// Releasing the mouse outside the popup after dragging something inside it also counts as a click on the dialog.
	let pressedOutside = false;
	const press = (event: PointerEvent) => {
		pressedOutside = event.target === dialog;
	};

	const click = (event: MouseEvent) => {
		if (event.target === dialog && pressedOutside) {
			dialog.close();
		}
	};
</script>

<dialog bind:this={dialog} onclose={close} onpointerdown={press} onclick={click}>
	<div class="popup">
		<div class="popup-content">
			{@render children()}
		</div>
		<Button buttonColor="var(--theme-dark)" textColor="var(--theme-dark)" onclick={() => dialog.close()}>Luk</Button>
	</div>
</dialog>

<style lang="scss">
	dialog {
		padding: 0;
		border: none;
		background: transparent;
		max-width: none;
		max-height: none;
		width: 100vw;
		height: 100vh;

		display: flex;
		justify-content: center;
		align-items: center;

		&::backdrop {
			background: rgba(100, 100, 100, 0.5);
		}
	}

	.popup {
		box-sizing: border-box;
		max-width: calc(100vw - 2rem);
		max-height: calc(100vh - 2rem);
		padding: 2rem;
		border-radius: 0.3rem;
		background: var(--theme-background);

		display: flex;
		flex-flow: column nowrap;

		align-items: end;
		gap: 2rem;

		// Only the content should shrink when it is too tall, not the close button.
		> :global(button) {
			flex-shrink: 0;
		}
	}

	// Long content scrolls, while the close button stays visible.
	.popup-content {
		min-height: 0;
		overflow-y: auto;
		outline: none; // Browsers focus scrollable content when the popup opens.

		// Leaves room for focus outlines, which would otherwise be cut off.
		padding: 0.5rem;
		margin: -0.5rem;
	}

	@media only screen and (max-width: 767px) {
		dialog {
			height: 100dvh; // Without the area behind the toolbars of the browser
		}

		.popup {
			max-height: calc(100dvh - 2rem);
			padding: 1rem;
			gap: 1rem;
		}

		// Never wider than the popup, not counting the negative margin.
		.popup-content {
			box-sizing: border-box;
			max-width: calc(100% + 1rem);
		}
	}
</style>
