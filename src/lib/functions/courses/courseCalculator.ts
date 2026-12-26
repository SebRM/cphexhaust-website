import courseParser from '#lib/functions/courses/courseParser.ts';
import { uploadFile } from '#lib/functions/fileUpload.ts';
import { toGeojsonFeatureCollection } from '#lib/functions/courses/toGeojsonFeatureCollection.ts';
import { toFile } from '#lib/functions/courses/toFile.ts';

import type { Feature, FeatureCollection } from 'geojson'; // GeoJson types.
import type { Course } from '#lib/types/courses.js';

// Entry point function for generating and calculating data from an uploaded course file.
// Takes a course object and returns a new course object with the calculated data.
const courseCalculator = async (course: Course, log: (msg: string) => void) => {
	// Check if GPX and/or KML files exist and convert (preferably KML) to GeoJson.
	// A file which has not been uploaded can be undefined, an empty object or have an empty address.
	let geojson: FeatureCollection;
	if (!course.kml?.address && !course.gpx?.address)
		throw Error('Ruten er gemt med hverken en KML- eller GPX-fil. Upload en fil og prøv igen.');
	else if (!course.kml?.address) geojson = await toGeojsonFeatureCollection(course.gpx);
	else geojson = await toGeojsonFeatureCollection(course.kml);
	log('GeoJson genereret. GPX eller KML filer, som ikke findes, genereres og uploades nu...');

	// Check if any of the two are missing and convert geojson back to KML/GPX, then upload.
	if (!course.kml?.address) {
		const { metadata, file } = await toFile('kml', geojson, course.name);
		await uploadFile(metadata.address, file);
		course.kml = metadata;
		log('KML-fil genereret og uploadet.');
	}
	if (!course.gpx?.address) {
		const { metadata, file } = await toFile('gpx', geojson, course.name);
		await uploadFile(metadata.address, file);
		course.gpx = metadata;
		log('GPX-fil genereret og uploadet.');
	}

	// Check that there is only one geometry in the file.
	const nFeatures = geojson.features.length;
	if (nFeatures !== 1) {
		throw new Error(`Den uploaded fil skal indeholde præcis én feature. Den indeholder ${nFeatures}`);
	}

	const newCourse = await courseParser(geojson.features[0] as Feature, log);

	return { ...course, ...newCourse };
};

export default courseCalculator;
