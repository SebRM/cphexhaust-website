<script lang="ts">
	interface Props {
		data: {
			__component: string;
			id: number;
			Overskrift: string;
			Underoverskrift: string;
			Knap: boolean;
			Knap_link: string;
		};
	}

	let { data }: Props = $props();
</script>

<div class="background"></div>

<div class="banner">
	<h1>{data.Overskrift}</h1>
	{#if data.Knap}
		<a href={data.Knap_link} class="action-btn">👉 {data.Underoverskrift} 👈</a>
	{:else}
		<h2>{data.Underoverskrift}</h2>
	{/if}
</div>

<style lang="scss">
	.banner {
		position: relative;
		margin-top: calc(-1 * clamp(0.6rem, 1.2vw, 1.5rem));
		height: calc(100vh - 4.4rem - 1px);
		width: 100vw;
		left: calc(-50vw + 50%);
		padding: 1rem;
		box-sizing: border-box;

		padding-top: clamp(3rem, 15vh, 10rem);

		display: flex;
		flex-flow: column nowrap;
		align-items: center;
		justify-content: start;

		h1 {
			font-size: clamp(2rem, 6vw, 4rem);
			max-width: 10em;
			text-align: center;
			color: var(--theme-dark);
			animation: text-in 1s forwards ease-out;
		}
		h2 {
			font-size: clamp(1.2rem, 2.4vw, 1.7rem);
			color: var(--theme-light);
			animation: text-in 1s forwards ease-out;
		}
		a.action-btn {
			font-size: clamp(1.2rem, 2.4vw, 1.7rem);
			color: white;
			animation: text-in 1s forwards ease-out;
			background-color: var(--theme-dark);
			text-decoration: none;
			padding: 0.4rem 0.8rem 0.6rem;
			border-radius: 1.2rem;

			&:hover {
				transform: scale(1.08) !important;
			}
		}
	}

	.background {
		position: absolute;
		top: calc(4.4rem + 1px);
		height: calc(100vh - 4.4rem - 1px);
		width: 100vw;
		left: 0;
		overflow: hidden;
		background-image: url('/baggrund-2025.svg');
		opacity: 0%;

		background-size: cover;
		background-position-x: center;
		background-position-y: bottom;

		animation-name: load;
		animation-duration: 1.5s;
		animation-delay: 0.5s;
		animation-direction: normal;
		animation-fill-mode: forwards;
		animation-iteration-count: 1;
		animation-timing-function: ease-out;
	}

	@media only screen and (max-width: 650px) {
		.banner {
			height: calc(55vh + 25vw);
		}

		.background {
			height: calc(55vh + 25vw);
		}
	}

	/*@media only screen and (max-height: 500px) {
		.banner {
			padding-top: 3rem;
		}
	}	*/

	@keyframes load {
		0% {
			opacity: 0%;
		}
		100% {
			opacity: 100%;
		}
	}

	@keyframes text-in {
		from {
			opacity: 0%;
			transform: translateY(-5rem);
		}
		to {
			opacity: 100%;
			transform: translateY(0);
		}
	}
</style>
