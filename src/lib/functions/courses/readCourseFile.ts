import { DOMParser } from '@xmldom/xmldom';
import { gpx, kml } from '@tmcw/togeojson'; // Converts kml and gpx to geojson.
import type { FeatureCollection } from 'geojson'; // GeoJson types.
import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';
import { getPendingUpload } from '#lib/functions/fileUpload.ts';
import { getFileLink } from '#lib/functions/files.ts';
import type { FileMetadata } from '#lib/types/fileMetadata.js';

/** Converts a GPX or KML file to GeoJSON. */
export const readCourseFile = async (file: File) => {
	const name = file.name.toLowerCase();
	const convert = name.endsWith('.gpx') ? gpx : name.endsWith('.kml') ? kml : undefined;
	if (!convert) throw new Error(`${file.name} er ikke en GPX- eller KML-fil.`);

	return convert(new DOMParser().parseFromString(await file.text(), 'text/xml')) as FeatureCollection;
};

/** Reads the file of a course, also if it hasn't been uploaded yet. */
export const readStoredCourseFile = async (metadata: FileMetadata) => {
	const pending = getPendingUpload(metadata.address);
	if (pending) return readCourseFile(pending);

	// The parameter avoids responses that the browser cached without CORS headers.
	const response = await fetch(getFileLink(metadata) + '?v=1');
	await assertResponseOk(response);

	// Users can rename files, but the type always tells what is in them.
	const extension = metadata.type === 'application/gpx+xml' ? 'gpx' : 'kml';
	return readCourseFile(new File([await response.blob()], `rute.${extension}`));
};
