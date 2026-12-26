<script lang="ts">
	import { page } from '$app/state';

	const currentPage = $derived(page.url.pathname);

	interface Props {
		links: string[];
		pageNames: string[];
	}

	const { links, pageNames }: Props = $props();
</script>

<nav>
	{#each pageNames as pageName, i (i)}
		<a class={{ current: links[i] === currentPage }} href={links[i]}>
			{pageName}
		</a>
	{/each}
</nav>

<style lang="scss">
	nav {
		display: flex;
		flex-flow: row wrap;
		gap: 0.25rem;
		width: fit-content;
		margin-bottom: 2rem;
		padding: 0.25rem;

		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
		background-color: white;

		a {
			padding: 0.5rem 1.5rem;
			border-radius: 0.3rem;
			color: var(--text-color);
			white-space: nowrap;
			text-decoration: none;

			&.current {
				background-color: var(--theme-dark);
				color: white;
			}

			&:hover:not(.current) {
				background-color: var(--theme-light);
				color: black;
			}
		}
	}
</style>
