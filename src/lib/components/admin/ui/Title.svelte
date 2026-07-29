<script lang="ts">
	let { children } = $props();
</script>

<h1>{@render children?.()}</h1>

<style lang="scss">
	h1 {
		height: 2rem;
		font-size: 2rem;
		margin-bottom: 0;
	}
</style>
