import { download } from '#lib/functions/files.ts';
import type { Course } from '#lib/types/courses.js';

// Function to download the selected course in the given format.
export const downloadCourse = async (course: Course, fileType: 'GPX' | 'KML' | 'PDF') => {
	const fileMetadatas = {
		GPX: course.gpx,
		KML: course.kml,
		PDF: course.pdf
	};
	await download(fileMetadatas[fileType]);
};

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

// Function to get the aspect ratio of the map from its bounds. Undefined if a new block has no bounds yet.
// Calculated here because Turf is a large download for visitors.
export const getAspectRatio = (bounds: [number, number, number, number] | undefined) => {
	if (!bounds) return undefined;
	const [west, south, east, north] = bounds.map(toRadians);

	// Great-circle distances along the southern and western edges, in Earth radii.
	const width = 2 * Math.asin(Math.cos(south) * Math.sin((east - west) / 2));
	const height = north - south;

	return width / height;
};
