<script lang="ts">
	import type { PageMetadata } from '#lib/types/pages.js';
	import type { Integrations } from '#lib/types/general.js';
	import { onMount } from 'svelte';
	import logoLong from '#lib/assets/logo-long.webp';
	import logoSquare from '#lib/assets/logo-square.webp';

	interface Props {
		navigablePages: PageMetadata[];
		date: string;
		integrations: Integrations;
	}

	let { navigablePages, date, integrations }: Props = $props();

	// svelte-ignore state_referenced_locally
	const year = date ? new Date(date).getFullYear() : '';

	let headerElement: HTMLElement | undefined = $state();
	let minHeaderWidth: number;
	let mobile = $state(false); // True if the nav is in mobile (hamburger) mode
	let shown = $state(false); // Determines if the nav is shown
	let narrow = $state(false); // If viewport is narrower than 330 px, the logo will be square

	onMount(() => {
		checkWidths();
		window.addEventListener('resize', checkWidths);
		return () => window.removeEventListener('resize', checkWidths);
	});

	// This function is run at load and every time the window is resized
	function checkWidths() {
		// Only run if the header element is loaded
		if (headerElement) {
			// Get the width of the Header element, which is the same as the viewport width unless it overflows
			const headerWidth = headerElement.scrollWidth;
			const viewportWidth = window.innerWidth;

			// If it is not already set to mobile and the header overflows (too much content for the screen horizontally), the mobile mode is enabled.
			if (!mobile && headerWidth > viewportWidth) {
				mobile = true;
				minHeaderWidth = headerWidth; // Set the minHeaderWidth which is used for getting the nav back to normal if the viewport gets wider.

				// If mobile is set and the viewport becomes wide enough again, turn mobile and transitions off and set shown to off to prepare for next time.
			} else if (mobile && viewportWidth > minHeaderWidth) {
				mobile = false;
				shown = false;
			}

			// If viewport is less than 330 it is narrow and the square logo is used.
			narrow = viewportWidth < 330;
		}
	}
</script>

<header bind:this={headerElement}>
	<a class="logo" href="/">
		<img src={narrow ? logoSquare : logoLong} width={narrow ? 192 : 504} height="192" alt="CPH Exhaust Trail logo" />
	</a>
	<nav class={{ mobile, shown }}>
		<ul>
			{#each navigablePages as page}
				<li>
					<a
						href={page.slug}
						onclick={() => {
							shown = false;
						}}
					>
						{page.title}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
	<a class="link-icon" href={'https://facebook.com/' + integrations.facebook}>
		<img src="/fb-icon.svg" title="Facebook" alt="Facebook logo icon" />
	</a>
	<a class="link-icon" href={'https://www.instagram.com/' + integrations.instagram}>
		<img src="/ig-icon.svg" title="Instagram" alt="Instagram logo icon" />
	</a>
	<!-- The active edition has no event until registration opens. -->
	{#if integrations.sportstiming}
		<a class="link-icon" href={'https://www.sportstiming.dk/event/' + integrations.sportstiming}>
			<img src="/st-icon.png" title={`Sportstiming ${year}`.trim()} alt="Sportstiming logo icon" />
		</a>
	{/if}

	{#if mobile}
		<button onclick={() => (shown = !shown)} class="menubutton">
			{#if shown}
				<span class="material-icons-round">close</span>
			{:else}
				<span class="material-icons-round">menu</span>
			{/if}
		</button>
	{/if}
</header>

<style lang="scss">
	$border: 1px solid var(--theme-contrast);

	header {
		display: flex;
		flex-flow: row nowrap;
		align-items: center;

		padding: 0.2rem clamp(1rem, 2vw, 2rem);
		overflow: hidden;

		background-color: white;
		border-bottom: $border;

		nav {
			margin: 0 clamp(0rem, 2vw, 1rem) 0 2rem;
			ul {
				display: flex;
				flex-flow: row nowrap;
				list-style: none;
				gap: clamp(1.2em, 1.8vw, 2.6rem);

				li > a {
					color: var(--heading-color);
					font-size: 1.2rem;
					text-decoration: none;
					position: relative;
				}
			}

			&.mobile {
				position: absolute;
				display: none;
				z-index: 1000;
				top: 4.4rem;
				right: 0;
				margin: 1px 0 0 0;
				padding: 0.5rem 0;
				background-color: white;

				&.shown {
					display: block;
					box-shadow: -0.3rem 0.3rem 2.5rem -0.5rem rgba(79, 79, 79, 0.75);
				}

				ul {
					flex-flow: column nowrap;
					gap: 0;

					li {
						text-align: right;

						/* Padding instead of gap, so the whole row can be tapped */
						> a {
							display: block;
							padding: 0.7rem 1.5rem;
						}
					}
				}
			}
		}

		.logo {
			height: 4rem;
			margin-right: auto;
			img {
				height: 100%;
				width: auto;
			}
		}

		.link-icon {
			width: 1.3rem;
			margin-left: 0.7rem;
			img {
				transform: translateY(0.1rem);
				width: 1.3rem;

				&:hover {
					transform: scale(1.1) translateY(0.1rem);
				}
			}
		}

		.menubutton {
			border: none;
			background: transparent;
			margin-left: 0.7rem;
			cursor: pointer;
			span {
				color: var(--heading-color);
				font-size: 2.1rem;
				transform: translate(0, 0.1rem);
			}
		}
	}

	/* Crazy effects not on touch screens */
	@media (hover: hover) {
		header > nav:not(.mobile) {
			ul > li > a {
				&::before {
					content: '';
					position: absolute;
					top: 50%;
					left: 50%;
					width: calc(60% + 5rem);
					height: calc(70% + 2rem);
					background-color: var(--theme-contrast);
					border-radius: 40%;
					transform: translate(-50%, -50%);
					z-index: 10;
					opacity: 0;
					transition:
						opacity 0.2s,
						filter 0.4s;
					filter: none;
				}

				&:hover::before {
					opacity: 1;
					transition: opacity 0.2s;
					filter: blur(4rem);
				}

				&:active::before {
					opacity: 1;
					transition:
						opacity 0.05s,
						filter 0.1s;
					filter: blur(3rem);
					width: calc(60% + 6rem);
					height: calc(70% + 3rem);
				}
			}
		}
	}
</style>
