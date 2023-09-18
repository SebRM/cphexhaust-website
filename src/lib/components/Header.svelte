<script lang="ts">
	import { onMount } from 'svelte';

	export let data: {
		fb: string;
		fbTooltip: string;
		st: string;
		stTooltip: string;
		pages: {
			title: string;
			url: string;
		}[];
	};

	let headerElement: HTMLElement;
	let minHeaderWidth: number;
	let mobile = false;
	let shown = false;
	let transitions = false;
	let narrow = false;

	onMount(() => {
		checkWidths();
		window.addEventListener('resize', checkWidths);
		return () => window.removeEventListener('resize', checkWidths);
	});

	function checkWidths() {
		if (headerElement) {
			const headerWidth = headerElement.scrollWidth;
			const viewportWidth = window.innerWidth;
			if (!mobile && headerWidth > viewportWidth) {
				mobile = true;
				minHeaderWidth = headerWidth;
				setTimeout(() => (transitions = true), 0.2);
			} else if (mobile && viewportWidth > minHeaderWidth) {
				mobile = false;
				shown = false;
				transitions = false;
			}
			narrow = viewportWidth < 330;
		}
	}
</script>

<header bind:this={headerElement}>
	<a class="logo" href="/">
		<img src={narrow ? '/logo-square.png' : '/logo-long.png'} alt="CPH Exhaust Trail logo" />
	</a>
	<nav class:mobile class:shown class:transitions>
		<ul>
			{#each data.pages as page}
				<li>
					<a
						href={page.url}
						on:click={() => {
							shown = false;
						}}>{page.title}</a
					>
				</li>
			{/each}
		</ul>
	</nav>
	<a class="link-icon" href={data.fb}>
		<img src="/fb-icon.svg" title={data.fbTooltip} alt="Facebook logo icon" />
	</a>
	<a class="link-icon" href={data.st}>
		<img src="/st-icon.png" title={data.stTooltip} alt="Sportstiming logo icon" />
	</a>
	{#if mobile}
		<button on:click={() => (shown = !shown)} class="menubutton">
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
					color: var(--text-color);
					font-size: 1.2rem;
					text-decoration: none;
					position: relative;
				}
			}

			&.mobile {
				position: absolute;
				z-index: 1000;
				top: 4.4rem;
				right: 0;
				transform: translateX(110%);

				margin: 1px 0 0 0;
				padding: 0.5rem;
				background-color: white;

				&.transitions {
					transition: transform 0.2s ease-in;
				}

				&.shown {
					transform: translateX(0%);
					transition: transform 0.2s ease-out;
					box-shadow: -0.3rem 0.3rem 2.5rem -0.5rem rgba(79, 79, 79, 0.75);
				}

				ul {
					flex-flow: column nowrap;
					gap: 0.5rem;

					li {
						text-align: right;
					}
				}
			}

			&:not(.mobile) {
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
						transition: opacity 0.2s, filter 0.4s;
						filter: none;
					}

					&:hover::before {
						opacity: 1;
						transition: opacity 0.2s;
						filter: blur(4rem);
					}

					&:active::before {
						opacity: 1;
						transition: opacity 0.05s, filter 0.1s;
						filter: blur(3rem);
						width: calc(60% + 6rem);
						height: calc(70% + 3rem);
					}
				}
			}
		}

		.logo {
			height: 4rem;
			margin-right: auto;
			img {
				height: 100%;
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
				font-size: 2.1rem;
				transform: translate(0, 0.1rem);
			}
		}
	}
</style>
