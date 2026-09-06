import { PUBLIC_GCS_BUCKET_URL } from '$env/static/public';

import { DOMParser } from '@xmldom/xmldom';
import { gpx, kml } from '@tmcw/togeojson'; // Converts kml and gpx to geojson.
import type { FeatureCollection } from 'geojson'; // GeoJson types.
import type { FileMetadata } from '$lib/types/fileMetadata';

export const toGeojsonFeatureCollection = async (fileMetadata: FileMetadata) => {
	const fileString = await (await fetch(PUBLIC_GCS_BUCKET_URL + fileMetadata.address + '?v=1')).text();
	const ext =
		fileMetadata.type === 'application/gpx+xml'
			? '.gpx'
			: fileMetadata.type === 'application/vnd.google-earth.kml+xml'
				? '.kml'
				: '';

	const doc = new DOMParser().parseFromString(fileString, 'text/xml');
	if (ext === '.gpx') return gpx(doc) as FeatureCollection;
	else if (ext === '.kml') return kml(doc) as FeatureCollection;
	else throw Error(`Ugyldig filtype ${fileMetadata.type}`);
};
