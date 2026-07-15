<script lang="ts">
	let { href }: { href: string } = $props();
</script>

<p class="back-link">
	<a {href}><span class="material-icons-round">arrow_back</span><span> Tilbage</span></a>
</p>

<style lang="scss">
	.back-link a {
		display: flex;
		align-items: center;
		gap: 0.5rem;
		margin-bottom: 2rem;

		&:hover {
			text-decoration: none;
		}
	}
</style>
