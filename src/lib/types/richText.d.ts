export interface RichText {
	time: number;
	version: string;
	blocks: RichTextBlock[];
}

type RichTextBlock =
	RichTextHeaderBlock | RichTextParagraphBlock | RichTextListBlock | RichTextDelimiterBlock | RichTextTableBlock;

interface RichTextHeaderBlock {
	type: 'header';
	id: string;
	data: {
		level: 2 | 3 | 4;
		text: string;
	};
}

interface RichTextParagraphBlock {
	type: 'paragraph';
	id: string;
	data: {
		text: string;
	};
}

interface RichTextListBlock {
	type: 'list';
	id: string;
	data: UnorderedListData | OrderedListData | ChecklistData;
}

interface RichTextDelimiterBlock {
	type: 'delimiter';
	id: string;
	data: {};
}

interface RichTextTableBlock {
	type: 'table';
	id: string;
	data: {
		useHeaders: boolean;
		headers: string[];
		rows: {
			cells: string[];
		}[];
	};
}

interface UnorderedListData {
	style: 'unordered';
	meta: {};
	items: {
		content: string;
		items: [];
		meta: {};
	}[];
}

interface OrderedListData {
	style: 'ordered';
	meta: {
		counterType: 'numeric' | 'lower-roman' | 'upper-roman' | 'lower-alpha' | 'upper-alpha';
		start: number;
	};
	items: {
		content: string;
		items: [];
		meta: {};
	}[];
}

interface ChecklistData {
	style: 'checklist';
	meta: {};
	items: {
		content: string;
		items: [];
		meta: {
			checked: boolean;
		};
	}[];
}
