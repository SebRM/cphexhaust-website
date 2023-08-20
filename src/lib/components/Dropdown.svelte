<script lang="ts">
	import { onMount, afterUpdate } from 'svelte';

	let dropdown: HTMLElement;
	export let trigger: HTMLElement;
	let isOpen = false;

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

	afterUpdate(positionDropdown);
</script>

<!-- svelte-ignore a11y-no-static-element-interactions -->
<!-- svelte-ignore a11y-click-events-have-key-events -->
<div
	class="dropdown-content"
	bind:this={dropdown}
	style="display: {isOpen ? 'flex' : 'none'}"
	on:click={handleDropdownClick}
>
	<slot />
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
