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

// Function to get the aspect ratio of the map from its bounds
export const getAspectRatio = async (bounds: [number, number, number, number]) => {
	const [west, south, east, north] = bounds;
	const { distance } = await import('@turf/turf');
	const height = distance([west, south], [west, north]);
	const width = distance([west, south], [east, south]);

	return `${width} / ${height}`;
};
