import courseParser from '#lib/functions/courses/courseParser.ts';
import { queueUpload } from '#lib/functions/fileUpload.ts';
import { readCourseFile, readStoredCourseFile } from '#lib/functions/courses/readCourseFile.ts';
import { toFile } from '#lib/functions/courses/toFile.ts';

import type { Feature } from 'geojson'; // GeoJson types.
import type { Course } from '#lib/types/courses.js';

// Generates files and calculates data from a chosen GPX or KML file, or from the stored one if none is given.
// Returns a new course object. Nothing is uploaded or saved before the user saves, and the given course isn't changed.
const courseCalculator = async (course: Course, log: (msg: string) => void, chosenFile?: File): Promise<Course> => {
	// A file which has not been uploaded can be undefined, an empty object or have an empty address.
	const storedFile = [course.kml, course.gpx].find((file) => file?.address);
	if (!chosenFile && !storedFile) throw new Error('Ruten har ingen fil. Vælg en GPX- eller KML-fil, og prøv igen.');

	const geojson = chosenFile ? await readCourseFile(chosenFile) : await readStoredCourseFile(storedFile!);
	log(`${chosenFile?.name ?? storedFile!.filename} er indlæst.`);

	// Check that there is only one geometry in the file.
	const nFeatures = geojson.features.length;
	if (nFeatures !== 1) throw new Error(`Filen skal indeholde præcis én feature. Den indeholder ${nFeatures}`);

	const calculated = await courseParser(geojson.features[0] as Feature, log);

	// A chosen file replaces both of the old ones. Otherwise only a missing one is generated.
	const getFile = async (format: 'gpx' | 'kml') => {
		if (chosenFile?.name.toLowerCase().endsWith(`.${format}`)) return queueUpload(chosenFile, 'uploads/courses/');
		if (!chosenFile && course[format]?.address) return course[format];

		const file = await toFile(format, geojson, course.name);
		log(`${format.toUpperCase()}-fil genereret.`);
		return queueUpload(file, 'generated/courses/');
	};

	return { ...course, ...calculated, gpx: await getFile('gpx'), kml: await getFile('kml') };
};

export default courseCalculator;
