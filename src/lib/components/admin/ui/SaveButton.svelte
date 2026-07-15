<script lang="ts">
	import BackLink from '$lib/components/admin/ui/BackLink.svelte';
	import Button from '$lib/components/admin/ui/Button.svelte';
	import Subtitle from '$lib/components/admin/ui/Subtitle.svelte';
	import Title from '$lib/components/admin/ui/Title.svelte';
	import TextField from '$lib/components/admin/ui/TextField.svelte';
	import CheckboxField from '$lib/components/admin/ui/CheckboxField.svelte';
	import { onMount } from 'svelte';
	import type { PageServerData } from '../../../../routes/admin/(admin-pages)/sider/[id]/$types';
	import { beforeNavigate } from '$app/navigation';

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
		right: 1.5rem;
	}

	.save-icon {
		font-size: 1.2rem;
	}
</style>
