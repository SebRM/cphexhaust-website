<script lang="ts">
	type Percentage = `${number}%`;
	interface Opts {
		f?: Percentage;
		h1?: Percentage;
		h2?: Percentage;
		t?: Percentage;
	}

	import { onMount } from 'svelte';

	export let data: {
		__component: string;
		id: number;
		Overskrift: string;
		Underoverskrift: string;
	};

	let bg: HTMLElement;

	onMount(() => {
		recurse('x', 18500, { f: '75%', h1: '80%' });
		recurse('y', 11500, { f: '95%', h1: '90%' });
	});

	const recurse = (which: 'x' | 'y', timeout: number, opts: Opts) => {
		const { f, h1, h2, t } = opts ?? {};
		let out: Opts = {};
		if (f && h1) out = { h2: h1, t: rando(h1) };
		if (t && h2) out = { f: t, h1: rando(t) };

		console.log({ which, ...out });
		setStyle(which, out);
		setTimeout(() => recurse(which, timeout, out), timeout);
	};

	const setStyle = (which: 'x' | 'y', opts: Opts) => {
		const { f, h1, h2, t } = opts ?? {};
		if (f) bg.style.setProperty(`--from-${which}`, f);
		if (h1) bg.style.setProperty(`--half1-${which}`, h1);
		if (h2) bg.style.setProperty(`--half2-${which}`, h2);
		if (t) bg.style.setProperty(`--to-${which}`, t);
	};

	const rando = (around: Percentage) => {
		// Get the numeric value
		let val = parseFloat(around.slice(0, -1));
		// Add a random value between -5 and 5
		val += Math.random() * 10 - 5;
		// If outside bounds, make it between 0 and 2 away from edge
		if (val > 100) val = 100 - Math.random() * 2;
		if (val < 0) val = 0 + Math.random() * 2;
		// Return percentage
		return `${val}%` as Percentage;
	};
</script>

<div bind:this={bg} class="background" />
<div class="banner">
	<h1>{data.Overskrift}</h1>
	<h2>{data.Underoverskrift}</h2>
</div>

<style lang="scss">
	.banner {
		position: relative;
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

		animation-name: load, scale, moveY, moveX;
		animation-duration: 1s, 20s, 23s, 37s;
		animation-delay: 0.5s, 0s, 0s, 0s;
		animation-direction: normal, alternate, alternate, alternate;
		animation-fill-mode: forwards, both, none, none;
		animation-iteration-count: 1, infinite, infinite, infinite;
		animation-timing-function: ease-out, cubic-bezier(0.445, 0.05, 0.55, 0.95),
			cubic-bezier(0.6, 0.15, 0.24, 0.87), cubic-bezier(0.6, 0.15, 0.24, 0.87);

		--from-x: 75%;
		--half1-x: 80%;
		--half2-x: 80%;
		--to-x: 75%;
		--from-y: 95%;
		--half1-y: 90%;
		--half2-y: 90%;
		--to-y: 95%;
	}

	@keyframes moveX {
		0% {
			background-position-x: var(--from-x);
		}
		50% {
			background-position-x: var(--half1-x);
		}
		51% {
			background-position-x: var(--half2-x);
		}
		100% {
			background-position-x: var(--to-x);
		}
	}

	@keyframes moveY {
		0% {
			background-position-y: var(--from-y);
		}
		50% {
			background-position-y: var(--half1-y);
		}
		51% {
			background-position-y: var(--half2-y);
		}
		100% {
			background-position-y: var(--to-y);
		}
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
