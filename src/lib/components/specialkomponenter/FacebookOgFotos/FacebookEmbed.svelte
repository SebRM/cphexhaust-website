<div class="embedded">
	<h2>Se det nyeste fra vores facebookside</h2>
	<!-- svelte-ignore a11y-missing-attribute -->
	<iframe src="/facebook-embed.html" />
</div>

<style lang="scss">
	.embedded {
		width: clamp(350px, 40vw, clamp(550px, 35vw, 700px));
		display: flex;
		flex-flow: column nowrap;
		align-items: center;
		justify-content: center;
		background-color: var(--theme-contrast);

		h2 {
			font-size: 1.5rem;
			margin: 0.5rem 1rem 0rem 1rem;
			text-align: center;
		}

		iframe {
			border: none;
			height: 33rem;
			width: clamp(200px, 90%, 500px);
		}
	}

	@media only screen and (max-width: 900px) {
		.embedded {
			width: 100vw;
		}
	}
</style>
