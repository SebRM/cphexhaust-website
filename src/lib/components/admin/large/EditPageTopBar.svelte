<script lang="ts">
	import Button from '#lib/components/admin/ui/Button.svelte';
	import Title from '#lib/components/admin/ui/Title.svelte';

	interface Props {
		changesMade: boolean;
		save: () => Promise<void>;
		title: string;
		backLink?: string;
		id?: string;
	}

	let { changesMade, save, title, backLink, id }: Props = $props();

	let bar: HTMLDivElement;
	let scrolled = $state(false); // Whether the bar is stuck to the top of the screen

	$effect(() => {
		const update = () => {
			const stuckAt = parseFloat(getComputedStyle(bar).top);
			scrolled = window.scrollY > 0 && bar.getBoundingClientRect().top <= stuckAt + 0.5;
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

<div class={['top', { scrolled }]} bind:this={bar}>
	<div class="title">
		{#if backLink}
			<a href={backLink} title="Tilbage" aria-label="Tilbage"><span class="material-icons-round">arrow_back</span></a>
		{/if}
		<Title>{title}</Title>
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

<!-- Outside the bar, so it scrolls away and the bar stays low. -->
{#if id}
	<p class="id">ID: &nbsp;{id}</p>
{/if}

<style lang="scss">
	.top {
		display: flex;
		flex-flow: row nowrap;
		justify-content: space-between;
		align-items: center;
		gap: 1rem;
		padding: 2rem 2rem 1rem;
		position: sticky;
		top: -1rem; // Half of the space above the title scrolls away.
		margin: -2rem -2rem 1rem -2rem;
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

	.title {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		min-width: 0;

		a {
			display: flex;

			&:hover {
				text-decoration: none;
			}
		}
	}

	.id {
		margin: -1rem 0 2rem;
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

	@media only screen and (max-width: 767px) {
		.top {
			padding: 1rem 1rem 0.5rem;
			top: -0.5rem;
			margin: -1rem -1rem 0.5rem -1rem;
		}

		.id {
			margin: -0.5rem 0 1rem;
		}
	}

	// Keeps the title on one line on the smallest phones.
	@media only screen and (max-width: 359px) {
		.title :global(h1) {
			font-size: 1.5rem;
		}
	}
</style>
