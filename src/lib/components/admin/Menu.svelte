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

	<MenuItem href="/admin/generelt" icon="settings" name="Generelt" />
	<MenuItem href="/admin/sider" icon="library_books" name="Sider" />
	<MenuItem href="/admin/ruter" icon="route" name="Ruter" />

	<MenuItem action={() => logout()} icon="logout" name="Log ud" end={true}></MenuItem>
</menu>

<style lang="scss">
	menu {
		position: sticky;
		top: 0;
		height: 100vh;
		display: flex;
		flex-flow: column nowrap;
		overflow-y: auto;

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
