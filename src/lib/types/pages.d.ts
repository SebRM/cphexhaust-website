export interface PageMetadata {
	title: string;
	slug: string;
	order: number;
	nav: boolean;
}

export interface Page extends PageMetadata {
	content: ContentBlock[];
}
