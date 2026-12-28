<!-- Lets the user choose any number of options. -->
<script lang="ts">
	import { formatSelection, type Option } from '#lib/functions/formatSelection.ts';

	interface Props {
		label: string;
		options: Option[];
		values?: string[];
		emptyText?: string; // Shown when nothing is chosen
	}

	let { label, options, values = $bindable(), emptyText = 'Ingen valgt' }: Props = $props();

	const id = $props.id();

	let field: HTMLElement;
	let isOpen = $state(false);

	let selection = $derived(formatSelection(values, options));
	let allChosen = $derived(options.every(({ value }) => values?.includes(value)));

	// Keeps the order of the options. Values that are no longer an option disappear.
	const choose = (isChosen: (value: string) => boolean) => {
		values = options.map(({ value }) => value).filter(isChosen);
	};
	const toggle = (changed: string) => choose((value) => (values?.includes(value) ?? false) !== (value === changed));
</script>

<svelte:window
	onclick={({ target }) => {
		if (!field.contains(target as Node)) isOpen = false;
	}}
	onkeydown={({ key }) => {
		if (key === 'Escape') isOpen = false;
	}}
/>

<div class="field" bind:this={field}>
	<label id="{id}-label" for={id}><b>{label}</b></label>

	<button
		{id}
		aria-labelledby="{id}-label {id}"
		aria-expanded={isOpen}
		title={selection}
		onclick={() => (isOpen = !isOpen)}
	>
		<span class="selection">{selection || emptyText}</span>
		<span class="material-icons-round" aria-hidden="true">arrow_drop_down</span>
	</button>

	{#if isOpen}
		<div class="options">
			{#if options.length > 1}
				<label class="all">
					<input
						type="checkbox"
						checked={allChosen}
						onchange={({ currentTarget }) => choose(() => currentTarget.checked)}
					/>
					Vælg alle
				</label>
			{/if}
			{#each options as { value, label } (value)}
				<label>
					<input type="checkbox" checked={values?.includes(value)} onchange={() => toggle(value)} />
					{label}
				</label>
			{:else}
				<p>Der er ingen at vælge imellem.</p>
			{/each}
		</div>
	{/if}
</div>

<style lang="scss">
	.field {
		position: relative;
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	button {
		box-sizing: content-box;
		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
		padding: 0 0.25rem 0 0.5rem;
		height: 2rem;
		width: 10.5rem; // One TextField
		background-color: white;
		color: black;
		cursor: pointer;

		display: flex;
		justify-content: space-between;
		align-items: center;

		// Keeps a long selection on one line.
		.selection {
			overflow: hidden;
			white-space: nowrap;
			text-overflow: ellipsis;
		}

		&:active,
		&:focus {
			border-color: var(--theme-dark);
			outline: 1px solid var(--theme-dark);
		}
	}

	.options {
		position: absolute;
		z-index: 10;
		top: calc(100% + 0.25rem);
		left: 0;
		min-width: 100%;
		box-sizing: border-box;
		max-height: 20rem;
		overflow-y: auto;
		padding: 0.25rem 0;
		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
		background-color: white;
		box-shadow: 0 0 1rem rgba(0, 0, 0, 0.2);

		label {
			display: flex;
			align-items: center;
			gap: 0.5rem;
			padding: 0.375rem 0.5rem;
			cursor: pointer;

			&.all {
				border-bottom: 1px solid var(--theme-light);
			}
		}

		p {
			margin: 0;
			padding: 0.375rem 0.5rem;
		}

		input {
			width: 1.25rem;
			height: 1.25rem;
			margin: 0;
			accent-color: var(--theme-dark);
		}
	}

	// Fills the width like TextField.
	@media only screen and (max-width: 767px) {
		button {
			box-sizing: border-box;
			height: calc(2rem + 2px);
			width: 100%;
		}
	}
</style>
