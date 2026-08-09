<script lang="ts">
	import Button from '$lib/components/admin/ui/Button.svelte';
	import type { Snippet } from 'svelte';

	interface Props {
		changesMade: boolean;
		save: () => Promise<void>;
		children: Snippet;
	}

	let { changesMade, save, children }: Props = $props();

	let scrolled = $state(false);

	$effect(() => {
		const update = () => {
			scrolled = window.scrollY > 0;
		};

		window.addEventListener('scroll', update);
		update();

		return () => window.removeEventListener('scroll', update);
	});
</script>

<div class="top" class:scrolled>
	<div>
		{@render children?.()}
	</div>
	<div class="save-btn-container">
		<Button
			buttonColor={changesMade ? 'var(--theme-contrast)' : 'gray'}
			textColor={changesMade ? 'white' : 'gray'}
			solid={changesMade}
			disabled={!changesMade}
			onclick={save}
		>
			<span class="material-icons-round save-icon">save</span> &nbsp; Gem
		</Button>
	</div>
</div>

<style lang="scss">
	.top {
		display: flex;
		flex-flow: row wrap;
		justify-content: space-between;
		padding: 2rem;
		position: sticky;
		top: 0;
		margin: -2rem -2rem 0 -2rem;
		background-color: var(--theme-background);
		z-index: 100;

		&.scrolled::after {
			content: '';
			position: absolute;
			left: 0;
			right: calc(-100vw);
			bottom: 0;
			border-bottom: 1px solid var(--theme-contrast);
			pointer-events: none;
		}
	}
</style>
