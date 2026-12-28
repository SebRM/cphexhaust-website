import type { SourceSpecification } from 'maplibre-gl';
import type { FileMetadata } from './fileMetadata.js';
import type { OrderedDocument } from './general.js';

interface MapLayer extends OrderedDocument {
	name: string;
	editionIds?: string[]; // The editions it is shown in
	source: Source;
	tileFile?: FileMetadata; // Tiles drawn from an orienteering map. Used instead of the addresses in source.
}

interface Source extends SourceSpecification {
	type: 'raster';
	tiles: string[];
	bounds?: [number, number, number, number];
	minzoom?: number;
	maxzoom?: number;
	tileSize: number;
}
