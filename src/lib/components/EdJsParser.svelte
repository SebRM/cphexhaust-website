<script lang="ts">
	import { env } from '$env/dynamic/public';
	import edjsParser from 'editorjs-html';

	interface Block {
		data: {
			type: string;
			caption?: string;
			file?: {
				url: string;
			};
			stretched?: boolean;
			items?: {
				text: string;
				checked: boolean;
			}[];
			message?: string;
			title?: string;
			content?: string[][];
			withHeadings?: boolean;
			text?: string;
		};
	}

	interface Props {
		data: {
			time: number;
			blocks: { type: string; data: object }[];
			version: string;
		}
	}

	let { data }: Props = $props();

	const parser = edjsParser({
		image: imageParser,
		delimiter: delimiterParser,
		checklist: checklistParser,
		warning: warningParser,
		table: tableParser,
		quote: quoteParser,
		mediaLib: () => '',
	});
	let htmls: string[] = $derived(parser.parse(data));
	

	function imageParser(block: Block) {
		const d = block.data;
		return `<img src="${env.PUBLIC_BACKEND}/${d.file?.url.substring(1)}" alt="${d.caption}" ${
			d.stretched ? 'class="stretched"' : ''
		}/>`;
	}

	function delimiterParser() {
		return `<hr/>`;
	}

	function checklistParser(block: Block) {
		const d = block.data;
		const is = d.items?.map((i) => {
			return `<input type="checkbox" ${
				i.checked ? 'checked="checked"' : ''
			} onclick="return false;"/>  <label>${i.text}</label>`;
		});
		return '<div class="checklist">' + is?.join('<br>') + '</div>';
	}

	function warningParser(block: Block) {
		return `<p><span class="warning">${block.data.title?.toUpperCase()}: </span>${
			block.data.message
		}</p>`;
	}

	function quoteParser(block: Block) {
		const d = block.data;
		return `<div class="quote">
				<blockquote>"${d.text}"</blockquote>
				<span>- ${d.caption}</span>
			</div>`;
	}

	function tableParser(block: Block) {
		const rows = block.data.content;
		const h = block.data.withHeadings;
		let html = '<table>';

		if (h) html += '<thead>';

		rows?.forEach((row, i) => {
			html += '<tr>';
			row.forEach((cell) => {
				if (i === 0 && h) {
					// This is the first row and headers are required
					html += '<th>' + cell + '</th>';
				} else {
					html += '<td>' + cell + '</td>';
				}
			});
			html += '</tr>'; // Close the table row
		});
		if (h) html += '</thead>';

		html += '</table>';
		return html;
	}
</script>

<div class="html-content">
	{#each htmls as html}
		<!-- eslint-disable-next-line svelte/no-at-html-tags -->
		{@html html}
	{/each}
</div>

<style lang="scss">
	.html-content {
		:global(h2) {
			font-size: 1.6rem;
		}
		:global(h3) {
			font-size: 1.35rem;
		}
		:global(h4) {
			font-size: 1.15rem;
		}

		:global(hr) {
			margin-bottom: 0.8rem;
			height: 1px;
			background-color: var(--theme-dark);
			border: none;
		}

		:global(div.checklist) {
			margin-bottom: 0.7rem;
		}

		:global(img) {
			width: 100%;
			margin-bottom: 0.5rem;
		}
		:global(.stretched) {
			width: 100vw;
			margin-left: calc(-50vw + 50%);
		}

		:global(ol) {
			padding-left: 1rem;
			margin-bottom: 0.8rem;

			:global(li) {
				padding-left: 0.2rem;
			}
		}
		:global(ul) {
			padding-left: 1.1rem;
			margin-bottom: 0.8rem;

			:global(li) {
				padding-left: 0rem;
			}
		}

		:global(.warning) {
			color: red;
		}

		:global(table) {
			margin-bottom: 0.8rem;
			border-collapse: collapse;
			border: 1px solid black;
			border-radius: 10px;

			:global(td),
			:global(th) {
				border: 1px solid black;
				padding: 0.34rem;
			}

			:global(th) {
				background-color: var(--theme-light);
				font-weight: bold;
				color: #000;
			}
		}

		:global(.quote) {
			margin-bottom: 0.8rem;
			:global(blockquote) {
				font-style: italic;
			}
		}
	}
</style>
