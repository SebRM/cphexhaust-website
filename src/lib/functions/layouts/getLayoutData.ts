import type { Feature, LineString } from 'geojson';
import type { Course } from '#lib/types/courses.js';
import type { Edition } from '#lib/types/editions.js';
import type { MapLayer } from '#lib/types/maps.js';
import type { Point } from '#lib/types/points.js';
import { getOrderedDocuments } from '#lib/functions/getOrderedDocuments.ts';
import { getMapSource } from '#lib/functions/maps/getMapSource.ts';
import { isValidPosition } from '#lib/functions/maps/position.ts';
import { isInEdition } from '#lib/functions/editions.ts';
import type { MapLabel } from '#lib/types/layouts.js';
import type { PageContent } from './composePage.ts';

export type LayoutCourse = Pick<Course, 'id' | 'name' | 'editionIds' | 'distance' | 'elevation' | 'displayTrack'>;

/** The maps and points that can be shown on a page. Unfinished ones are left out. */
export const getMapsAndPoints = async () => {
	const [maps, points] = await Promise.all([
		getOrderedDocuments<MapLayer>('maps'),
		getOrderedDocuments<Point>('points')
	]);
	return {
		maps: maps.filter((map) => getMapSource(map).tiles[0]),
		points: points.filter(({ geometry }) => isValidPosition(geometry.coordinates))
	};
};

/** The map that visitors see first in the given edition. */
export const getDefaultMap = (maps: MapLayer[], edition?: Edition) =>
	maps.find((map) => isInEdition(map, edition?.id)) ?? maps[0];

/** What a page shows for the given route and edition. The points are the same as on the website in that edition. */
export const getPageContent = (
	course: LayoutCourse | undefined,
	edition: Edition | undefined,
	points: Point[],
	labels: MapLabel[] = []
): PageContent => {
	const track: Feature<LineString> | undefined = course?.displayTrack && JSON.parse(course.displayTrack);
	return {
		name: course?.name ?? '',
		edition: edition?.name,
		distance: course?.distance,
		elevation: course?.elevation,
		track: track?.geometry.coordinates ?? [],
		points: points.filter((point) => isInEdition(point, edition?.id)),
		labels
	};
};
