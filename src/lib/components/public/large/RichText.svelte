<script lang="ts">
	import type { RichText } from '#lib/types/richText.js';

	let { richText }: { richText?: RichText } = $props();

	const orderedListTypeMapping = {
		numeric: '1',
		'lower-roman': 'i',
		'upper-roman': 'I',
		'lower-alpha': 'a',
		'upper-alpha': 'A'
	} as const;

	const richTextNormalized: RichText = $derived({
		time: 0,
		blocks: [],
		version: '2.31.6',
		...richText
	});
</script>

{#each richTextNormalized.blocks as block}
	<!-- Paragraph -->
	{#if block.type === 'paragraph'}
		<p>{@html block.data.text}</p>

		<!-- Header 2, 3 and 4 -->
	{:else if block.type === 'header'}
		{#if block.data.level === 2}
			<h2>{@html block.data.text}</h2>
		{:else if block.data.level === 3}
			<h3>{@html block.data.text}</h3>
		{:else if block.data.level === 4}
			<h4>{@html block.data.text}</h4>
		{/if}

		<!-- Delimiter (horisontal rule) -->
	{:else if block.type === 'delimiter'}
		<hr />

		<!-- List variations -->
	{:else if block.type === 'list'}
		<!-- Unordered list -->
		{#if block.data.style === 'unordered'}
			<ul>
				{#each block.data.items as item}
					<li>{@html item.content}</li>
				{/each}
			</ul>

			<!-- Checklist -->
		{:else if block.data.style === 'checklist'}
			<ul class="checklist">
				{#each block.data.items as item}
					<li>
						{#if item.meta.checked}
							<span class="material-icons-round">check_box</span>
						{:else}
							<span class="material-icons-round">check_box_outline_blank</span>
						{/if}
						{@html item.content}
					</li>
				{/each}
			</ul>

			<!-- Ordered list -->
		{:else if block.data.style === 'ordered'}
			<ol start={block.data.meta.start} type={orderedListTypeMapping[block.data.meta.counterType]}>
				{#each block.data.items as item}
					<li>{@html item.content}</li>
				{/each}
			</ol>
		{/if}

		<!-- Table -->
	{:else if block.type === 'table'}
		<table>
			<!-- Table head-->
			{#if block.data.useHeaders}
				<thead>
					<tr>
						{#each block.data.headers as th}
							<th>{@html th}</th>
						{/each}
					</tr>
				</thead>
			{/if}

			<!-- Table body -->
			<tbody class={{ nohead: !block.data.useHeaders }}>
				{#each block.data.rows as row}
					<tr>
						{#each row.cells as td}
							<td>{@html td}</td>
						{/each}
					</tr>
				{/each}
			</tbody>
		</table>
	{/if}
{/each}

<style lang="scss">
	h2 {
		font-size: 2rem;
	}

	h3 {
		font-size: 1.5rem;
	}

	h4 {
		font-size: 1.2rem;
	}

	hr {
		margin-bottom: 0.8rem;
		height: 1px;
		background-color: var(--theme-dark);
		border: none;
	}

	li {
		color: var(--text-color);
	}

	ul {
		//padding-left: 1rem;
		margin-bottom: 0.8rem;
		list-style-position: inside;
	}

	ul.checklist {
		list-style-type: none;

		li {
			display: flex;
			gap: 0.5rem;
			align-content: center;

			span.material-icons-round {
				align-self: center;
				font-size: 1rem;
			}
		}
	}

	ol {
		margin-bottom: 0.8rem;
		padding-left: 1rem;

		li {
			padding-left: 0.5rem;
		}
	}

	table {
		border-collapse: separate;
		border-spacing: 0;
		border: 1px solid var(--theme-light);
		border-radius: 0.3rem;
		overflow: hidden;
		margin-bottom: 0.8rem;

		th,
		td {
			padding: 0.5rem;
			border-right: 1px solid var(--theme-light);
			border-bottom: 1px solid var(--theme-light);
		}

		/* Remove borders on the outside */
		tr > th:last-child,
		tr > td:last-child {
			border-right: none;
		}

		tbody tr:last-child > td {
			border-bottom: none;
		}

		thead {
			background-color: var(--theme-dark);

			th {
				color: white;
				text-align: left;
			}
		}
	}
</style>
