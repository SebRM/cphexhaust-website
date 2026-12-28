<!-- Creates an edition, which can take over content from another one. -->
<script lang="ts">
	import type { Edition } from '#lib/types/editions.js';

	import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';
	import { getEditionOptions } from '#lib/functions/editions.ts';
	import Button from '#lib/components/admin/ui/Button.svelte';
	import CheckboxField from '#lib/components/admin/ui/CheckboxField.svelte';
	import Popup from '#lib/components/admin/ui/Popup.svelte';
	import SelectField from '#lib/components/admin/ui/SelectField.svelte';
	import Subtitle from '#lib/components/admin/ui/Subtitle.svelte';
	import TextField from '#lib/components/admin/ui/TextField.svelte';

	interface Props {
		editions: Edition[]; // Newest first
		onCreated: (id: string, name: string) => void;
		close: () => void;
	}

	let { editions, onCreated, close }: Props = $props();

	let name = $state('');
	// svelte-ignore state_referenced_locally
	let copyFrom = $state(editions[0]?.id ?? '');
	let withCourses = $state(false);
	let isCreating = $state(false);
	let error = $state('');

	const create = async () => {
		if (isCreating) return;
		isCreating = true;
		error = '';
		try {
			const response = await fetch('/admin/api/editions', {
				method: 'POST',
				headers: { 'Content-Type': 'application/json' },
				body: JSON.stringify({ name, copyFrom: copyFrom || undefined, withCourses })
			});
			await assertResponseOk(response);
			onCreated((await response.json()).id, name.trim());
		} catch (e) {
			console.error('Could not create the edition:', e);
			error = e instanceof Error ? e.message : String(e);
			isCreating = false;
		}
	};
</script>

<Popup {close}>
	<Subtitle>Tilføj udgave</Subtitle>

	<div class="content">
		<TextField label="Navn" bind:value={name} placeholder="F.eks. 2028" />
		{#if editions.length}
			<SelectField
				label="Overtag kort og punkter fra"
				bind:value={copyFrom}
				options={[...getEditionOptions(editions), { value: '', label: 'Ingen' }]}
			/>
			{#if copyFrom}
				<CheckboxField label="Ruter" indepth="Overtag også ruterne" bind:value={withCourses} />
			{/if}
		{/if}
		<p>
			{#if copyFrom}Området på kortet følger også med.{/if}
			Udgaven vises først i ruteviseren, når den er valgt under "Vis udgaver" på siden med ruteviseren.
		</p>

		{#if error}
			<p class="error" role="alert">{error}</p>
		{/if}

		<Button
			buttonColor={name.trim() ? 'var(--theme-contrast)' : 'gray'}
			textColor="white"
			solid
			onclick={create}
			disabled={!name.trim() || isCreating}
		>
			{isCreating ? 'Tilføjer...' : 'Tilføj udgave'}
		</Button>
	</div>
</Popup>

<style lang="scss">
	.content {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 1rem;
		margin-top: 1rem;
		max-width: 25rem;
	}

	p {
		margin: 0;
	}

	.error {
		color: #c00000;
	}
</style>
