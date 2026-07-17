<script lang="ts">
	import Button from '$lib/components/admin/ui/Button.svelte';

	interface Props {
		changesMade: boolean;
		save: () => Promise<void>;
	}

	let { changesMade, save }: Props = $props();
</script>

<div class="save-button-container">
	<Button
		buttonColor={changesMade ? 'var(--theme-contrast)' : 'gray'}
		textColor={changesMade ? 'white' : 'gray'}
		solid={changesMade}
		disabled={!changesMade}
		onclick={save}
	>
		<span class="material-icons-round save-icon">save</span> &nbsp; Gem
	</Button>
</div>

<style lang="scss">
	.save-button-container {
		position: absolute;
		top: 1.8rem;
		right: 2rem;
	}

	.save-icon {
		font-size: 1.2rem;
	}
</style>
