import type { SourceSpecification } from 'maplibre-gl';

interface MapLayer {
	name: string;
	displayName?: string;
	source: Source;
}

interface Source extends SourceSpecification {
	type: 'raster';
	tiles: string[];
	bounds?: [number, number, number, number];
	minzoom?: number;
	maxzoom?: number;
	tileSize: number;
}
