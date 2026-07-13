<script lang="ts">
	import { goto } from '$app/navigation';
	import MenuItem from './MenuItem.svelte';

	async function logout() {
		await fetch('/admin', {
			method: 'POST'
		});

		goto('/admin');
	}
</script>

<menu>
	<img src="/logo-long.png" alt="Copenhagen Exhaust Trail Logo" />
	<span class="admin">admin</span>

	<MenuItem href="generelt" icon="settings" name="Generelt" />
	<MenuItem href="sider" icon="library_books" name="Sider" />
	<MenuItem href="ruter" icon="route" name="Ruter" />

	<MenuItem action={() => logout()} icon="logout" name="Log ud" end={true}></MenuItem>
</menu>

<style lang="scss">
	menu {
		min-height: 100vh;
		width: 10rem;
		display: flex;
		flex-flow: column nowrap;
		border-right: 1px solid var(--theme-dark);

		img {
			width: 9rem;
			margin: 0.5rem;
		}

		span.admin {
			align-self: center;
			transform: translateY(-1.5rem);
		}
	}
</style>
