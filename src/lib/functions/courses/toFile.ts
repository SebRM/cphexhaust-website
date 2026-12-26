import type { FeatureCollection } from 'geojson'; // GeoJson types.
import type { FileMetadata } from '#lib/types/fileMetadata.js';
import { createFileAddress } from '#lib/functions/createFileAddress.ts';

// Converts geojson to kml or gpx file object.
export const toFile = async (
	format: 'kml' | 'gpx',
	geojsonFeatureCollection: FeatureCollection,
	name: string
): Promise<{ metadata: FileMetadata; file: File }> => {
	// Dynamically import either toKML ot GeoJsonToGpx and convert.
	let str = '';
	if (format === 'kml') {
		const { toKML } = await import('@placemarkio/tokml');
		str = toKML(geojsonFeatureCollection);
	} else {
		const { default: GeoJsonToGpx } = await import('@dwayneparton/geojson-to-gpx');
		str = new XMLSerializer().serializeToString(GeoJsonToGpx(geojsonFeatureCollection).documentElement);
	}

	// Create file object from the string
	const file = new File([str], `${name}.${format}`, {
		type: 'application/' + (format === 'kml' ? 'vnd.google-earth.kml+xml' : 'gpx+xml')
	});

	const address = createFileAddress('generated/courses/', `${name}.${format}`);

	return { metadata: { address, type: file.type, size: file.size, filename: `${name}.${format}` }, file };
};
