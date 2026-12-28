<script lang="ts">
	import { onMount, type Snippet } from 'svelte';

	interface Props {
		trigger: HTMLElement | undefined; // The element that opens and closes the dropdown
		children: Snippet;
	}

	let { trigger, children }: Props = $props();
	let dropdown: HTMLElement;
	let isOpen = $state(false);

	onMount(() => {
		function handleClick(event: MouseEvent): void {
			const target = event.target as Node;

			if (trigger?.contains(target)) {
				isOpen = !isOpen;
			} else if (!dropdown?.contains(target)) {
				isOpen = false;
			}
		}

		document.addEventListener('click', handleClick);
		window.addEventListener('resize', positionDropdown);

		return () => {
			document.removeEventListener('click', handleClick);
			window.removeEventListener('resize', positionDropdown);
		};
	});

	function handleDropdownClick(event: MouseEvent): void {
		if ((event.target as Element).closest('button')) {
			isOpen = false;
		}
	}

	function positionDropdown() {
		if (!trigger || !dropdown) return;

		const rect = trigger.getBoundingClientRect();

		// Make sure the dropdown isn't outside the screen to the right. window.innerWidth can't be used,
		// because it grows on phones when something is outside the screen.
		const maxLeft = document.documentElement.clientWidth - dropdown.offsetWidth - 8;

		// rect is relative to the screen, but the dropdown is positioned relative to its offsetParent.
		const origin = (dropdown.offsetParent ?? document.body).getBoundingClientRect();
		dropdown.style.left = `${Math.max(Math.min(rect.left, maxLeft), 0) - origin.left}px`;
		dropdown.style.top = `${rect.bottom - origin.top}px`;
	}

	// Reactive positioning: run when `isOpen`, `trigger` or `dropdown` change.
	$effect(() => {
		if (isOpen && trigger && dropdown) {
			positionDropdown();
		}
	});
</script>

<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="dropdown-content"
	bind:this={dropdown}
	style="display: {isOpen ? 'flex' : 'none'}"
	onclick={handleDropdownClick}
>
	{@render children()}
</div>

<style>
	.dropdown-content {
		position: absolute;
		z-index: 1;
		box-shadow: 0 0 1rem rgba(0, 0, 0, 0.2);
		background-color: white;
		color: black;
		border-radius: 0.25rem;

		padding: 0.2rem;
		white-space: nowrap;
		max-height: calc(100dvh - 4rem);
		overflow-y: auto;
		box-sizing: border-box;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
</style>
