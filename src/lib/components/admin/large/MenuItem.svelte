<script lang="ts">
	import { page } from '$app/state';

	interface Props {
		icon: string;
		name: string;
		href?: string;
		action?: () => void;
		end?: boolean;
	}

	let { icon, name, href = '', action, end = false }: Props = $props();

	let currentPage = $derived(page.url.pathname);
</script>

{#if href && !action}
	<a {href} class={{ active: currentPage.startsWith(href), end }}>
		<span class="material-icons-round">{icon}</span>
		<span>{name}</span>
	</a>
{:else if action}
	<button onclick={() => action()} class={{ end }}>
		<span class="material-icons-round">{icon}</span>
		<span>{name}</span>
	</button>
{/if}

<style lang="scss">
	a,
	button {
		display: flex;
		align-items: center;
		justify-content: left;
		gap: 1rem;
		padding: 0.5rem;

		background-color: inherit;
		border: 0px;

		span {
			font-size: 1.5rem;
			color: black;
		}

		&:hover {
			text-decoration: none;
			background-color: var(--theme-light);
			cursor: pointer;
		}

		&.end {
			margin-top: auto;
		}
	}

	a.active {
		background-color: var(--theme-dark);
		span {
			color: white;
		}
	}

	@media only screen and (max-width: 767px) {
		a,
		button {
			flex-direction: column;
			justify-content: center;
			gap: 0.125rem;
			padding: 0.5rem;

			span:last-child {
				font-size: 0.875rem;
				white-space: nowrap;
			}

			&.end {
				margin-top: 0;
			}
		}
	}
</style>
