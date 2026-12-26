import type { Course } from '#lib/types/courses.js';
import type { Feature, LineString, Position } from 'geojson';
import { point, lineString, distance, along } from '@turf/turf'; // to calculate distances and interpolate points.
import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';

// Maximum distance between the points used to calculate total ascent. Small enough to include ditches and knolls.
const M_PER_POINT = 1;
// Approximate distance between the points stored for the chart.
const M_PER_DATA_POINT = 5;
// The maximum accepted by /admin/api/elevations.
const POINTS_PER_REQUEST = 2000;

const courseParser = async (displayTrack: Feature, log: (msg: string) => void) => {
	// Check that the feature is a LineString.
	if (displayTrack.type !== 'Feature' || displayTrack.geometry.type !== 'LineString')
		throw Error(`Ugyldig fil uploaded. Featuren er ikke en LineString, men en ${displayTrack.geometry.type}`);

	// The input LineString
	const line: LineString = displayTrack.geometry;

	// Array of positions to get elevation for.
	const coords = [] as Position[];

	// Counter for cummulative length.
	let cummulativeLength = 0;

	// Runs a loop for every point along the LineString.
	const lineLen = line.coordinates.length - 1;
	for (let i = 0; i < lineLen; i++) {
		// Get start and end point of this segment.
		const start = point(line.coordinates[i]);
		const end = point(line.coordinates[i + 1]);

		// Get the segment and its length.
		const seg = lineString([start.geometry.coordinates, end.geometry.coordinates]);
		const segLength = distance(start, end, { units: 'meters' });

		// Points are equally distributed along the segment, so the amount of points is rounded up.
		const nPoints = Math.ceil(segLength / M_PER_POINT);

		// Add the start of the segment and the interpolated points. The end is added as the start of the next segment.
		for (let j = 0; j < nPoints; j++) {
			const pointLength = (segLength * j) / nPoints;
			const interpolatedPoint = along(seg, pointLength, { units: 'meters' });
			coords.push([
				interpolatedPoint.geometry.coordinates[0],
				interpolatedPoint.geometry.coordinates[1],
				cummulativeLength + pointLength
			]);
		}

		// Increase cummulative length.
		cummulativeLength += segLength;
	}

	// Include last point in the points array.
	coords.push([line.coordinates[lineLen][0], line.coordinates[lineLen][1], cummulativeLength]);

	log(
		`Beregner højde for ${coords.length} punkter med højst ${M_PER_POINT} meter imellem og gemmer et datapunkt ca. hver ${M_PER_DATA_POINT} meter.`
	);

	// The output LineString, to become dataTrack.
	const newLine: LineString = {
		type: 'LineString',
		coordinates: []
	};

	let totalAscent = 0;
	let prevElevation = Infinity;
	let nextDataPoint = 0; // Distance from the start where the next data point should be stored.

	for (let i = 0; i < coords.length; i += POINTS_PER_REQUEST) {
		const chunk = coords.slice(i, i + POINTS_PER_REQUEST);
		log(`Henter højde for punkt ${i + 1} til ${i + chunk.length} af ${coords.length}`);
		const elevations = await fetchElevations(chunk);

		for (const [j, [lng, lat, length]] of chunk.entries()) {
			const elevation = elevations[j];

			// Check if elevation is higher and increment total ascent.
			if (elevation > prevElevation) totalAscent += elevation - prevElevation;
			prevElevation = elevation;

			// Data points are chosen by distance to space them evenly, which the chart relies on. The last point is always included.
			// They are rounded to what is relevant for display (at most 6 cm), as they are downloaded by all visitors.
			if (length >= nextDataPoint || i + j === coords.length - 1) {
				newLine.coordinates.push([round(lng, 6), round(lat, 6), round(elevation, 2), round(length, 1)]);
				nextDataPoint = (Math.floor(length / M_PER_DATA_POINT) + 1) * M_PER_DATA_POINT;
			}
		}
	}

	const dataTrack: Feature = {
		type: 'Feature',
		properties: {},
		geometry: newLine
	};

	return {
		calculatedAt: Date.now(),
		startPoint: displayTrack.geometry.coordinates[0],
		finishPoint: coords[coords.length - 1],
		distance: coords[coords.length - 1][2],
		elevation: totalAscent,
		displayTrack: JSON.stringify(displayTrack),
		dataTrack: JSON.stringify(dataTrack)
	} as Partial<Course>; // Partial because the function only returns some of the properties of a Course.
};

export default courseParser;

// Gets the elevation of each point through our own server, which keeps the API key for Datafordeler secret.
const fetchElevations = async (points: Position[]) => {
	const response = await fetch('/admin/api/elevations', {
		method: 'POST',
		headers: {
			'Content-Type': 'application/json'
		},
		body: JSON.stringify({ points: points.map(([lng, lat]) => [lng, lat]) })
	});
	await assertResponseOk(response);

	const { elevations } = (await response.json()) as { elevations: number[] };
	if (elevations.length !== points.length)
		throw Error(`Modtog ${elevations.length} højder for ${points.length} punkter. Prøv igen.`);

	return elevations;
};

const round = (value: number, decimals: number) => Number(value.toFixed(decimals));
