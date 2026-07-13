<!-- @migration-task Error while migrating Svelte code: Can't migrate code with afterUpdate. Please migrate by hand. -->
<script lang="ts">
	import { onMount } from 'svelte';

	interface Props {
		trigger: HTMLElement;
		children: any;
	}

	let dropdown: HTMLElement;
	let { trigger = $bindable(), children }: Props = $props();
	let isOpen = $state(false);

	onMount(() => {
		function handleClick(event: MouseEvent): void {
			if (
				dropdown &&
				!dropdown.contains(event.target as Node) &&
				!(event.target as Element).closest('.dropdown-content')
			) {
				isOpen = false;
			}

			if (trigger && trigger.contains(event.target as Node)) {
				isOpen = true;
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
		if (event.target instanceof HTMLButtonElement) {
			isOpen = false;
		}
	}

	function positionDropdown() {
		if (!trigger || !dropdown) return;

		const rect = trigger.getBoundingClientRect();

		dropdown.style.left = `${rect.left}px`;
		dropdown.style.top = `${rect.bottom}px`;

		// Make sure dropdown isn't outside screen to the right.
		const distRight = window.innerWidth - (rect.left + dropdown.offsetWidth);
		if (distRight <= 0) {
			dropdown.style.left = `${rect.left + distRight - 50}px`;
		}
	}

	// Reactive positioning: run when `isOpen`, `trigger` or `dropdown` change.
	$effect(() => {
			if (isOpen && trigger && dropdown) {
				positionDropdown();
			}
		}
	)
</script>


<!-- svelte-ignore a11y_click_events_have_key_events -->
<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
	class="dropdown-content"
	bind:this={dropdown}
	style="display: {isOpen ? 'flex' : 'none'}"
	onclick={handleDropdownClick}
>
	{@render children?.()}
</div>

<style>
	.dropdown-content {
		position: absolute;
		z-index: 1;
		box-shadow: 0 0 1rem rgba(0, 0, 0, 0.2);
		background-color: white;
		border-radius: 0.25rem;

		padding: 0.2rem;
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
</style>
