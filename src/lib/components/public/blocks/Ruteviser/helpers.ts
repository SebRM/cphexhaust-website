import { download } from '#lib/functions/files.ts';
import type { Bounds } from '#lib/functions/maps/tileGrid.ts';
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

// The area of the race in Geel Skov. Reserves space for the map until the real area is known, which is almost always the same.
export const USUAL_BOUNDS: Bounds = [12.47751, 55.798804, 12.527245, 55.811746];

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

// Function to get the aspect ratio of the map from its bounds.
// Calculated here because Turf is a large download for visitors.
export const getAspectRatio = (bounds: Bounds) => {
	const [west, south, east, north] = bounds.map(toRadians);

	// Great-circle distances along the southern and western edges, in Earth radii.
	const width = 2 * Math.asin(Math.cos(south) * Math.sin((east - west) / 2));
	const height = north - south;

	return width / height;
};
