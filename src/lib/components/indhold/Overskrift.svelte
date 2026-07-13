<script lang="ts">
	interface Props {
		overskrift: string;
	}

	let { overskrift }: Props = $props();
</script>

<h1>{overskrift}</h1>

<style>
	h1 {
		font-size: 2.2rem;
	}
</style>
