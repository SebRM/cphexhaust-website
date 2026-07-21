import type { OutputData } from '@editorjs/editorjs';

type RichText = OutputData;

// Generic component

export type ContentBlock =
	| OverskriftBlock
	| TekstBlock
	| BannerBlock
	| TreKolonnerBlock
	// Specialkomponenter
	| ForsideBannerBlock
	| FacebookOgFotosBlock
	| RuteviserBlock;

// Indholdskomponenter

interface OverskriftBlock {
	type: 'overskrift';
	overskrift: string;
}

interface TekstBlock {
	type: 'tekst';
	richText: RichText;
}

interface BannerBlock {
	type: 'banner';
	overskrift: string;
	richText: RichText;
}

interface TreKolonnerBlock {
	type: 'treKolonner';
	overskrift1: string;
	overskrift2: string;
	overskrift3: string;
	column1: RichText;
	column2: RichText;
	column3: RichText;
	belowColumns: RichText;
	colour: 'light' | 'dark' | 'contrast';
}

// Specialkomponenter

interface ForsideBannerBlock {
	type: 'forsideBanner';
	overskrift: string;
	underoverskrift: string;
	button: boolean;
	buttonLink: string;
}

interface FacebookOgFotosBlock {
	type: 'facebookOgFotos';
}

interface RuteviserBlock {
	type: 'ruteviser';
}
