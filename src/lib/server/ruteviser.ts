import type { Feature, LineString } from 'geojson';
import type { RuteviserData } from '#lib/types/ruteviser.js';
import type { Course } from '#lib/types/courses.js';
import type { MapLayer } from '#lib/types/maps.js';
import type { Point } from '#lib/types/points.js';
import { isInEdition } from '#lib/functions/editions.ts';
import { getMapSource } from '#lib/functions/maps/getMapSource.ts';
import { isValidBounds, type Bounds } from '#lib/functions/maps/tileGrid.ts';
import { getEditions } from './editions';
import { getGeneralData } from './general';
import { getDocuments } from './orderedCollection';

const COURSE_FIELDS = ['name', 'gpx', 'kml', 'pdf', 'distance', 'elevation', 'displayTrack', 'dataTrack'];

/** The area around the routes, with a margin of a tenth on each side. */
const fitBounds = (courses: Course[]): Bounds | undefined => {
	const positions = courses.flatMap(({ displayTrack }) =>
		displayTrack ? (JSON.parse(displayTrack) as Feature<LineString>).geometry.coordinates : []
	);
	if (!positions.length) return undefined;

	let [west, south, east, north] = [Infinity, Infinity, -Infinity, -Infinity];
	for (const [lng, lat] of positions) {
		west = Math.min(west, lng);
		south = Math.min(south, lat);
		east = Math.max(east, lng);
		north = Math.max(north, lat);
	}
	const [marginX, marginY] = [(east - west) / 10, (north - south) / 10];
	const bounds = [west - marginX, south - marginY, east + marginX, north + marginY];
	return isValidBounds(bounds) ? bounds : undefined;
};

/** Everything the route viewer shows in one of the visible editions. If the requested one isn't available, the active
 * edition is used, or else the newest. */
export const getRuteviserData = async (visibleIds: string[], requestedId?: string | null): Promise<RuteviserData> => {
	const [allEditions, { activeEditionId }, allCourses, allMaps, allPoints] = await Promise.all([
		getEditions(),
		getGeneralData(),
		getDocuments('courses', ['editionIds', 'distance']) as Promise<Pick<Course, 'id' | 'editionIds' | 'distance'>[]>,
		getDocuments('maps') as Promise<MapLayer[]>,
		getDocuments('points') as Promise<Point[]>
	]);

	// Anything that is unfinished would only cause errors. Routes have no distance until they have been calculated.
	const usableCourses = allCourses.filter(({ distance }) => distance !== undefined);
	const usableMaps = allMaps.filter((map) => getMapSource(map).tiles[0]);
	const usablePoints = allPoints.filter(({ geometry }) => geometry.coordinates.length >= 2);

	const available = allEditions.filter(
		({ id }) =>
			visibleIds.includes(id) &&
			usableCourses.some((course) => isInEdition(course, id)) &&
			usableMaps.some((map) => isInEdition(map, id))
	);
	const edition =
		available.find(({ id }) => id === requestedId) ??
		available.find(({ id }) => id === activeEditionId) ??
		available[0];
	if (!edition) return { editions: [], courses: [], maps: [], points: [] };

	// The routes are large, so only those that are needed are read.
	const courseIds = usableCourses.filter((course) => isInEdition(course, edition.id)).map(({ id }) => id!);
	const courses = (await getDocuments('courses', COURSE_FIELDS, courseIds, true)) as unknown as Course[];

	return {
		editions: available.map(({ id, name }) => ({ id, name })),
		edition: edition.id,
		bounds: isValidBounds(edition.bounds) ? edition.bounds : fitBounds(courses),
		courses,
		maps: usableMaps.filter((map) => isInEdition(map, edition.id)),
		points: usablePoints.filter((point) => isInEdition(point, edition.id))
	};
};
