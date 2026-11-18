import { mount, unmount } from 'svelte';
import TableEditor from './EditorjsTableEditor.svelte';
import type { RichTextTableBlock } from '#lib/types/richText.js';

export interface TableData {
	useHeaders: boolean;
	headers: string[];
	rows: {
		cells: string[];
	}[];
}

interface EditorJSData {
	data?: TableData;
}

// Header icon svg generate by chat
const HEADER_ICON = `
<svg width="18" height="18" viewBox="0 0 24 24">
	<path d="M3 4h18v16H3zM3 8h18" stroke="currentColor" stroke-width="2" fill="none"/>
</svg>
`;

export default class CustomEditorjsTable {
	private data: TableData;

	private wrapper!: HTMLDivElement;
	private component: ReturnType<typeof mount> | undefined;

	constructor({ data }: EditorJSData) {
		this.data = $state(
			data?.headers && data?.rows // if both headers and rows exist and contain content
				? data // then use existing data
				: {
						useHeaders: true,
						headers: ['', ''],
						rows: [{ cells: ['', ''] }]
					} // otherwise create empty table
		);
	}

	// Enables inline toolbar
	static get enableLineBreaks() {
		return true;
	}

	static get toolbox() {
		return {
			title: 'Table',
			icon: '▦'
		};
	}

	render() {
		this.wrapper = document.createElement('div');

		this.component = mount(TableEditor, {
			target: this.wrapper,
			props: {
				data: this.data
			}
		});

		return this.wrapper;
	}

	renderSettings() {
		return [
			{
				label: 'Tabeloverskrifter',
				icon: HEADER_ICON,
				isActive: this.data.useHeaders,
				onActivate: () => {
					this.data.useHeaders = !this.data.useHeaders;
				}
			}
		];
	}

	save() {
		return $state.snapshot(this.data);
	}

	destroy() {
		if (this.component) {
			unmount(this.component);
		}
	}
}
