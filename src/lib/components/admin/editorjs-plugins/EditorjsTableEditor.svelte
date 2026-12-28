<script lang="ts">
	import type { TableData } from './customEditorjsTable.svelte.ts';

	interface Props {
		data: TableData;
	}

	let { data = $bindable() }: Props = $props();

	let hoveredRow: number | null = $state(null);
	let hoveredColumn: number | null = $state(null);

	const addRow = (i: number) => {
		data.rows.splice(i, 0, { cells: Array(data.headers.length).fill('') });
	};

	const addColumn = (i: number) => {
		data.headers.splice(i, 0, '');
		data.rows.forEach((row) => {
			row.cells.splice(i, 0, '');
		});
	};

	const deleteRow = (i: number) => {
		data.rows.splice(i, 1);
	};

	const deleteColumn = (i: number) => {
		data.headers.splice(i, 1);
		data.rows.forEach((row) => {
			row.cells.splice(i, 1);
		});
	};
</script>

<div
	class="wrapper"
	role="presentation"
	onkeydown={(e) => {
		if (e.key === 'Tab') {
			e.stopPropagation();
		}
	}}
>
	<table>
		{#if data.useHeaders}
			<thead>
				<tr>
					{#each data.headers as header, i}
						<th>
							<div
								bind:innerHTML={data.headers[i]}
								tabindex="0"
								contenteditable
								class="input"
								role="textbox"
								onpaste={(e) => {
									e.stopPropagation();
								}}
							></div>
						</th>
					{/each}
				</tr>
			</thead>
		{/if}
		<tbody
			onmouseleave={() => {
				hoveredColumn = null;
				hoveredRow = null;
			}}
		>
			{#each data.rows as row, i}
				<tr>
					{#each row.cells as cell, j}
						<td
							onmouseenter={() => {
								hoveredRow = i;
								hoveredColumn = j;
							}}
						>
							<div
								bind:innerHTML={data.rows[i].cells[j]}
								tabindex="0"
								contenteditable
								class="input"
								role="textbox"
								onpaste={(e) => {
									e.stopPropagation();
								}}
							></div>
							{#if hoveredRow === i && hoveredColumn === j}
								<button class="add top" onclick={() => addRow(i)}>
									<span class="material-icons-round"> add </span>
								</button>
								<button class="add bottom" onclick={() => addRow(i + 1)}
									><span class="material-icons-round"> add </span>
								</button>
								<button class="add left" onclick={() => addColumn(j)}>
									<span class="material-icons-round">add</span>
								</button>
								<button class="add right" onclick={() => addColumn(j + 1)}>
									<span class="material-icons-round">add</span>
								</button>
							{/if}
						</td>
					{/each}
					<td
						onmouseenter={() => {
							hoveredRow = i;
							hoveredColumn = null;
						}}
						class="delete-container"
					>
						{#if hoveredRow === i}
							<button onclick={() => deleteRow(i)} class="delete row">
								<span class="material-icons-round"> delete </span>
							</button>
						{/if}
					</td>
				</tr>
			{/each}
			<tr class="delete-container">
				{#each data.headers as header, j}
					<td
						onmouseenter={() => {
							hoveredColumn = j;
							hoveredRow = null;
						}}
						class="delete-container"
					>
						{#if hoveredColumn === j}
							<button onclick={() => deleteColumn(j)} class="delete column">
								<span class="material-icons-round"> delete </span>
							</button>
						{/if}
					</td>
				{/each}
			</tr>
		</tbody>
	</table>
</div>

<style lang="scss">
	.wrapper {
		padding: 0.4rem 0;
	}

	td,
	th {
		position: relative;
		height: 1rem;
		min-width: 4rem;
		padding: 0.5rem;
		text-align: left;
		border: 1px solid var(--theme-light);
		border-collapse: collapse;
		color: var(--text-color);
	}

	table {
		border-collapse: collapse;
	}

	th {
		color: white;
		background-color: var(--theme-dark);
	}

	div.input {
		&:active,
		&:focus {
			outline: none;
		}
	}

	button.add {
		$buttonSize: 0.875rem;

		position: absolute;
		z-index: 100;
		display: flex;
		justify-content: center;
		align-items: center;
		border: 1px solid var(--theme-dark);
		border-radius: 0.3rem;
		height: $buttonSize;
		width: $buttonSize;
		background-color: white;
		color: var(--theme-dark);
		font-size: 1rem;
		text-align: center;
		vertical-align: center;

		&:hover {
			background-color: var(--theme-dark);
			color: white;
			cursor: pointer;
			border: 1px solid white;
		}

		span {
			font-size: $buttonSize;
		}

		&.top {
			top: calc(-0.5 * $buttonSize - 0.5px);
			left: calc(50% - 0.5 * $buttonSize);
		}

		&.bottom {
			bottom: calc(-0.5 * $buttonSize - 0.5px);
			left: calc(50% - 0.5 * $buttonSize);
		}

		&.left {
			left: calc(-0.5 * $buttonSize - 0.5px);
			top: calc(50% - 0.5 * $buttonSize);
		}

		&.right {
			right: calc(-0.5 * $buttonSize - 0.5px);
			top: calc(50% - 0.5 * $buttonSize);
		}
	}

	tr.delete-container {
		height: 2rem;
		border: 0;
	}

	td.delete-container {
		position: relative;
		border: 0;

		button.delete {
			position: absolute;
			display: flex;
			justify-content: center;
			align-items: center;
			height: 2rem;
			width: 2rem;

			border: none;
			color: var(--text-color);
			background-color: transparent;

			&:hover {
				cursor: pointer;
				color: red;
			}

			span {
				vertical-align: center;
			}

			&.row {
				top: calc(50% - 1rem);
				right: 2.5rem;
			}

			&.column {
				top: 0.2rem;
				left: calc(50% - 1rem);
			}
		}
	}

	// Wide tables scroll sideways on narrow screens. The padding leaves room for the add buttons at the edges.
	@media only screen and (max-width: 767px) {
		.wrapper {
			overflow-x: auto;
			padding: 0.5rem;
		}
	}
</style>
