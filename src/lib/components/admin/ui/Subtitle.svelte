<script lang="ts">
	let { children } = $props();
</script>

<h2>{@render children?.()}</h2>

<style lang="scss">
	h2 {
		font-size: 1.5rem;
		margin-bottom: 0.5rem;
	}
</style>
