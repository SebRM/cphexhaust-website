<script lang="ts">
	import { goto } from '$app/navigation';
	import logo from '#lib/assets/logo-long.webp';
	import MenuItem from './MenuItem.svelte';

	async function logout() {
		await fetch('/admin', {
			method: 'POST'
		});

		goto('/admin');
	}
</script>

<menu>
	<img src={logo} width="504" height="192" alt="Copenhagen Exhaust Trail Logo" />
	<span class="admin">admin</span>

	<MenuItem href="/admin/generelt" icon="settings" name="Generelt" />
	<!--<MenuItem href="/admin/variable" icon="tune" name="Variable" />-->
	<MenuItem href="/admin/sider" icon="library_books" name="Sider" />
	<MenuItem href="/admin/ruter" icon="route" name="Ruter" />
	<!-- <MenuItem href="/admin/resultater" icon="table_chart" name="Resultater" /> -->
	<!--<MenuItem href="/admin/sportstiming" icon="dashboard" name="Sportstiming" />-->

	<MenuItem action={() => logout()} icon="logout" name="Log ud" end={true}></MenuItem>
</menu>

<style lang="scss">
	menu {
		flex-shrink: 0;
		position: sticky;
		top: 0;
		height: 100vh;
		display: flex;
		flex-flow: column nowrap;
		overflow-y: auto;

		border-right: 1px solid var(--theme-dark);

		img {
			width: 9rem;
			height: auto;
			margin: 0.5rem;
			align-self: center;
		}

		span.admin {
			align-self: center;
			transform: translateY(-1.5rem);
		}
	}

	@media only screen and (max-width: 767px) {
		menu {
			position: static;
			height: auto;
			flex-flow: row nowrap;
			align-items: stretch;
			border-right: none;
			border-bottom: 1px solid var(--theme-dark);

			img {
				width: 5.5rem;
				min-width: 0;
				margin: 0.5rem auto 0.5rem 0.5rem;
			}

			span.admin {
				display: none;
			}
		}
	}
</style>
