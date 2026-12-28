import { getFileLink } from '#lib/functions/files.ts';
import type { MapLayer, Source } from '#lib/types/maps.js';

/** The source of the map for MapLibre, which is either an uploaded file with tiles or the address of a tile server. */
export const getMapSource = ({ source, tileFile }: Pick<MapLayer, 'source' | 'tileFile'>): Source => {
	if (!tileFile?.address) return source;

	// The pmtiles protocol finds the tiles in the file. See pmtilesProtocol.ts.
	return { ...source, tiles: [`pmtiles://${encodeURI(getFileLink(tileFile))}/{z}/{x}/{y}`] };
};
