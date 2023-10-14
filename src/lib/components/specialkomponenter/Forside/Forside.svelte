<script lang="ts">
	import { onMount } from 'svelte';

	export let data: {
		__component: string;
		id: number;
		Overskrift: string;
		Underoverskrift: string;
	};

	let bg: HTMLElement;

	const rando = (val: number) => {
		// Add a random value between -5 and 5
		val += Math.random() * 10 - 5;
		// If outside bounds, make it between 0 and 2 away from edge
		if (val > 100) val = 100 - Math.random() * 2;
		if (val < 0) val = 0 + Math.random() * 2;
		// Return percentage
		return val;
	};

	let posX = Math.random() * 100;
	let posY = Math.random() * 100;

	let transition = 'none';

	const initializeAnimations = () => {
		posX = rando(posX);
		posY = rando(posY);
		transition =
			'background-position-x 23s cubic-bezier(0.6, 0.15, 0.24, 0.87), background-position-y 13s cubic-bezier(0.6, 0.15, 0.24, 0.87)';

		bg.addEventListener('transitionend', (e: TransitionEvent) => {
			console.log('here?');
			if (e.propertyName === 'background-position-x') {
				console.log('x');
				posX = rando(posX);
			} else if (e.propertyName === 'background-position-y') {
				posY = rando(posY);
			}
		});

		bg.dispatchEvent(
			new TransitionEvent('transitionend', { propertyName: 'background-position-x' })
		);
		bg.dispatchEvent(
			new TransitionEvent('transitionend', { propertyName: 'background-position-y' })
		);
	};

	onMount(initializeAnimations);
</script>

<div
	bind:this={bg}
	class="background"
	style="background-position-x: {posX}%; background-position-y: {posY}%; transition: {transition};"
/>
<div class="banner">
	<h1>{data.Overskrift}</h1>
	<h2>{data.Underoverskrift}</h2>
</div>

<style lang="scss">
	.banner {
		position: relative;
		top: calc(-1 * clamp(0.6rem, 1.2vw, 1.5rem));
		height: calc(100vh - 4.4rem - 1px);
		width: 100vw;
		margin-left: calc(-50vw + 50%);
		padding: 1rem;
		box-sizing: border-box;

		display: flex;
		flex-flow: column nowrap;
		align-items: center;
		justify-content: center;

		h1 {
			font-size: clamp(2rem, 6vw, 4rem);
			max-width: 15em;
			text-align: center;
			color: var(--theme-dark);
			animation: text-in 1s forwards ease-out;
		}
		h2 {
			font-size: clamp(1.2rem, 2.4vw, 1.7rem);
			color: var(--theme-light);
			animation: text-in 1s forwards ease-out;
		}
	}

	.background {
		position: absolute;
		top: calc(4.4rem + 1px);
		height: calc(100vh - 4.4rem - 1px);
		width: 100vw;
		left: 0;
		overflow: hidden;
		background-image: url('/baggrund.svg');
		opacity: 0%;
		background-size: 600%;

		animation-name: load, scale;
		animation-duration: 2s, 20s;
		animation-delay: 0.9s, 0s;
		animation-direction: normal, alternate;
		animation-fill-mode: forwards, both;
		animation-iteration-count: 1, infinite;
		animation-timing-function: ease-out, cubic-bezier(0.445, 0.05, 0.55, 0.95);
	}

	@keyframes scale {
		0% {
			background-size: 600%;
		}
		100% {
			background-size: 1000%;
		}
	}

	@keyframes load {
		0% {
			opacity: 0%;
		}
		100% {
			opacity: 30%;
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
