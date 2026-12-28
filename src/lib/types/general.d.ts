import type { RichText } from '#lib/types/richText.js';
import type { FileMetadata } from '#lib/types/fileMetadata.js';

export interface OrderedDocument {
	id?: string;
	order?: number;
}

export interface General {
	activeEditionId?: string; // The edition whose date and event ID are shown on the website
	date?: string; // From before it was moved to the editions, like startTime
	startTime?: string;
	integrations: Integrations;
	footer: Footer;
	sponsors: Sponsor[];
}

export interface Footer {
	overskrift1: string;
	overskrift2: string;
	overskrift3: string;
	copyright: string;
	column1: RichText;
	column2: RichText;
	column3: RichText;
}

export interface Sponsor extends OrderedDocument {
	name: string;
	link: string;
	logo?: FileMetadata; // Missing until a logo has been uploaded.
	active: boolean;
}

export interface Integrations {
	facebook: string;
	instagram: string;
	sportstiming?: string; // From before it was moved to the editions. Visitors get it from the active edition.
}
