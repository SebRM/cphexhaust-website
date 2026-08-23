import type { RichText } from '$lib/types/richText';
import type { FileMetadata } from '$lib/types/fileMetadata';

export interface ListItemData {
	id?: string;
	order?: number;
	[key: string]: string | boolean | number | undefined;
}

export interface General {
	date: string; // String date in yyyy-mm-dd format (Date strings format)
	startTime: string; // String time in 24h HH:mm or HH:mm:ss format.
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

export interface Sponsor extends ListItemData {
	name: string;
	link: string;
	logo: FileMetadata;
	active: boolean;
}

export interface Integrations {
	facebook: string;
	instagram: string;
	sportstiming: string;
}
