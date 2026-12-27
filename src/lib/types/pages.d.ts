export interface PageMetadata {
	title: string;
	slug: string;
	order: number;
	nav: boolean;
}

export interface Page extends PageMetadata {
	description?: string; // Shown by search engines and when the page is shared. Missing on pages from before it was added.
	content: ContentBlock[];
}
