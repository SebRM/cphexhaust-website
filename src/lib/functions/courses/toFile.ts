import type { FeatureCollection } from 'geojson'; // GeoJson types.

// Converts geojson to kml or gpx file object.
export const toFile = async (
	format: 'kml' | 'gpx',
	geojsonFeatureCollection: FeatureCollection,
	name: string
): Promise<File> => {
	// Dynamically import either toKML ot GeoJsonToGpx and convert.
	let str = '';
	if (format === 'kml') {
		const { toKML } = await import('@placemarkio/tokml');
		str = toKML(geojsonFeatureCollection);
	} else {
		const { default: GeoJsonToGpx } = await import('@dwayneparton/geojson-to-gpx');
		str = new XMLSerializer().serializeToString(GeoJsonToGpx(geojsonFeatureCollection).documentElement);
	}

	return new File([str], `${name}.${format}`);
};
