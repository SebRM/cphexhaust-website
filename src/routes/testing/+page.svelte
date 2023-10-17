<script lang="ts">
</script>

<div class="parent">
	<div class="child-1" />
	<div class="child-2" />
</div>

<style lang="scss">
	.parent {
		outline: 1px solid red;

		width: 100vw;
		height: 37rem;
		display: flex;
		flex-flow: row nowrap;

		.child-1 {
			background-color: var(--theme-contrast);
			width: clamp(350px, 40vw, clamp(550px, 35vw, 700px));
		}

		.child-2 {
			background-color: lightgreen;
			flex-grow: 1;
		}
	}
</style>
