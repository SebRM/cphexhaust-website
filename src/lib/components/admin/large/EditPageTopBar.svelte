<script lang="ts">
	import Button from '#lib/components/admin/ui/Button.svelte';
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

	let saving = $state(false);

	const processSave = async () => {
		if (saving || !changesMade) return;
		saving = true;

		try {
			await save();
		} catch (error) {
			console.error(error);
			alert(`Ændringerne blev ikke gemt.\n${error instanceof Error ? error.message : String(error)}`);
		} finally {
			saving = false;
		}
	};
</script>

<div class={['top', { scrolled }]}>
	<div>
		{@render children?.()}
	</div>
	<div class="save-btn-container">
		<Button
			buttonColor={changesMade ? 'var(--theme-contrast)' : 'gray'}
			textColor={changesMade ? 'white' : 'gray'}
			solid={changesMade}
			disabled={!changesMade}
			onclick={processSave}
		>
			{#if saving}
				<span class="btn-txt loading material-icons-round save-icon">loop</span>
			{:else}
				<span class="btn-txt"><span class="material-icons-round save-icon">save</span> Gem</span>
			{/if}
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

	.btn-txt {
		display: flex;
		align-items: center;
		justify-content: space-between;
		width: 4rem;
	}

	.loading {
		animation: rotate 1.2s linear infinite;
		justify-content: center;
	}

	@keyframes rotate {
		from {
			transform: rotate(0deg);
		}
		to {
			transform: rotate(360deg);
		}
	}
</style>
