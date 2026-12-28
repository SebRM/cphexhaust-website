import type { SourceSpecification } from 'maplibre-gl';
import type { FileMetadata } from './fileMetadata.js';

interface MapLayer {
	name: string;
	displayName?: string;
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
