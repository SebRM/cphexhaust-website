import type { FileMetadata } from './fileMetadata.js';
import type { OrderedDocument } from './general.js';

export type PageSize = 'a4-portrait' | 'a4-landscape' | 'a3-portrait' | 'a3-landscape';

/** The design of a page with a route map, which is used to generate PDFs of routes. */
export interface Layout extends OrderedDocument {
	name: string;
	pageSize: PageSize;
	scale: number; // F.eks. 10000 for 1:10 000
	center: [lng: number, lat: number]; // The place on the map in the middle of the page
	elements: LayoutElement[]; // On top of the map. Later ones cover earlier ones.
}

/** All measures are in mm from the top left corner of the page. */
interface Box {
	x: number;
	y: number;
	width: number;
	height: number;
}

interface BaseElement extends Box {
	id: string;
}

export interface BoxElement extends BaseElement {
	type: 'box';
	color: string;
}

interface TextStyle {
	font: 'barlow' | 'roboto';
	bold: boolean;
	size: number; // Points, like in Word
	color: string;
}

export interface TextElement extends BaseElement, TextStyle {
	type: 'text';
	text: string; // Can contain placeholders like {navn}
	align: 'left' | 'center' | 'right';
}

export interface ImageElement extends BaseElement {
	type: 'image';
	file: FileMetadata;
}

export interface LegendElement extends BaseElement, TextStyle {
	type: 'legend';
}

/** An area that covers a part of the map. It stays in the same place on the map if the map is moved on the page. */
export interface PolygonElement {
	id: string;
	type: 'polygon';
	color: string;
	points: { lng: number; lat: number }[]; // Not arrays, since Firestore can't store arrays in arrays
}

export type LayoutElement = BoxElement | TextElement | ImageElement | LegendElement | PolygonElement;

/** A text shown on the map at a place on the route, f.eks. '2 RUNDER'. */
export interface MapLabel {
	text: string;
	lng: number;
	lat: number;
}

/** The choices made when the PDF of a route was generated. */
export interface PdfOptions {
	layoutId: string;
	mapId: string;
	editionId?: string; // Missing if there were no editions
	labels: MapLabel[];
}
