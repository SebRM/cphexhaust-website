<script lang="ts">
	import logo from '#lib/assets/logo-long-large.webp';

	let { form } = $props();
</script>

<svelte:head>
	<title>Admin • CPH Exhaust Trail</title>
</svelte:head>

<div class="admin-logon-container">
	<img src={logo} width="960" height="365" alt="Copenhagen Exhaust Trail Logo" />
	<span class="admin">admin</span>
	<form method="POST">
		<input type="password" name="password" id="pswd" placeholder="Adgangskode" />
		<button type="submit">OK</button>
	</form>

	<p>{form?.error}</p>
</div>

<style lang="scss">
	.admin-logon-container {
		height: 100vh;
		display: flex;
		flex-flow: column nowrap;
		align-items: center;
		justify-content: center;
		padding-bottom: 15vh;

		img {
			width: clamp(10rem, 50vw, 30rem);
			height: auto;
		}

		span.admin {
			transform: translateY(clamp(-3rem, -5vw, -1rem));
			font-size: clamp(1rem, 3vw, 2.5rem);
		}

		form {
			display: flex;
			align-items: center;
			gap: 0.5rem;

			input {
				border: 1px solid var(--theme-dark);
				border-radius: 0.3rem;
				height: 2rem;
				width: 10rem;
				padding: 0 0.5rem;
				font-size: 1.2rem;
			}

			button {
				border: 1px solid var(--theme-dark);
				border-radius: 0.3rem;
				background-color: var(--theme-dark);
				color: white;
				height: 2rem;
				width: 2.5rem;
				font-size: 1.2rem;

				&:hover {
					cursor: pointer;
				}
			}
		}

		p {
			height: 1rem;
			margin-top: 1rem;
			color: red;
		}
	}
</style>
