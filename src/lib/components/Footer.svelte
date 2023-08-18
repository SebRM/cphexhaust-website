<script lang="ts">
	import EdJsParser from './EdJsParser.svelte';

	export let data: {
		column1: string;
		column2: string;
	};
</script>

<footer>
	<div class="col-1">
		<EdJsParser data={JSON.parse(data.column1)} />
	</div>
	<div class="col-2">
		<EdJsParser data={JSON.parse(data.column2)} />
	</div>
</footer>

<style lang="scss">
	footer {
		margin-top: auto;
	}
</style>
