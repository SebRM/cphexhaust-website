import turf from 'turf'; // to calculate distances and interpolate points.
import { Feature, LineString, Position } from 'geojson';

const routeParser = async (
	displayTrack: Feature,
	mPerDataPoint = 7,
	ascentPointsPerDataPoint = 3,
	calculate = true
) => {
	if (displayTrack.type !== 'Feature' || displayTrack.geometry.type !== 'LineString')
		throw Error(
			`Invalid route file, feature is not of type LineString, rather ${displayTrack.geometry.type}`
		);

	// If calculate is false, skip elevation and distance calculation and return only start and finish point.
	if (!calculate) {
		console.log(
			`\x1b[34m\x1b[1mROUTE UPLOAD: \x1b[0m\x1b[94mCCalculate option is disabled. Returning without elevation, distance and data_track.\x1b[97m`
		);
		return {
			displayTrack: displayTrack,
			startPoint: displayTrack.geometry.coordinates[0],
			finishPoint: displayTrack.geometry.coordinates[displayTrack.geometry.coordinates.length - 1],
		}
	}

	// The input LineString
	const line: LineString = displayTrack.geometry;

	// metres per point to calculate total ascent from. Defaults to 7/3 = 2.33 m.
	const mPerPoint = mPerDataPoint / ascentPointsPerDataPoint;

	// Array of positions to get elevation for.
	const coords = [] as Position[];

	// Counter for cummulative length.
	let cummulativeLength = 0;

	// Runs a loop for every point along the LineString.
	const lineLen = line.coordinates.length - 1;
	for (let i = 0; i < lineLen; i++) {
		// Get start and end point of this segment.
		const start = turf.point(line.coordinates[i]);
		const end = turf.point(line.coordinates[i + 1]);

		// Get the segment and its length.
		const seg = turf.lineString([start.geometry.coordinates, end.geometry.coordinates]);
		const segLength = turf.distance(start, end, 'meters');

		// Find the length between each interpolated point by dividing the total segment length by the amount of points in the segment.
		// Points are equally distributed along the segment, so amount of points is rounded up.
		const interpolatedLength = segLength / Math.ceil(segLength / mPerPoint);

		// Loop to add additional points at each interpolated point, roughly every mPerPoint metres.
		for (let j = 0; j < segLength; j += interpolatedLength) {
			const interpolatedPoint = turf.along(seg, j, 'meters');
			coords.push([
				interpolatedPoint.geometry.coordinates[0],
				interpolatedPoint.geometry.coordinates[1],
				cummulativeLength + j,
			]);
		}

		// Increase cummulative length.
		cummulativeLength += segLength;
	}

	// Include last point in the points array.
	coords.push([line.coordinates[lineLen][0], line.coordinates[lineLen][1], cummulativeLength]);

	// Console log status: amount of points and distance between points.
	console.log(
		`\x1b[34m\x1b[1mROUTE UPLOAD: \x1b[0m\x1b[94mCalculating elevation from ${coords.length} total points and saving data for every ${ascentPointsPerDataPoint} points, resulting in a data point roughly every ${mPerDataPoint} metres.\x1b[97m`
	);

	// The output LineString, to become dataTrack.
	const newLine: LineString = {
		type: 'LineString',
		coordinates: [],
	};

	// Counter for total ascent.
	let totalAscent = 0;
	let prevElevation = 9999;

	// Runs a loop to calculate total ascent and generate output LineString.
	// The loops divides the array into chunks of 400, then 8 chunks of 50 in each.
	// This is to optimize API calls.
	const BIGCHUNK = 400;
	const SMALLCHUNK = 50;
	for (let i = 0; i < coords.length; i += BIGCHUNK) {
		// Define array to store 8 promises returning array of elevations.
		const promises = [] as Promise<number[]>[];
		// Slice the array into a big chunk.
		const bigchunk = coords.slice(i, i + BIGCHUNK);
		// Loop over the 400 items in bigchunk, 50 at a time (8 iterations total).
		for (let j = 0; j < bigchunk.length; j += SMALLCHUNK) {
			// Slice into smallchunk with 50 elements..
			const smallchunk = bigchunk.slice(j, j + SMALLCHUNK);
			// Add the promise of those 50 points to the promises array.
			promises.push(fetchElevations(smallchunk.map((p) => `POINT(${p[0]} ${p[1]})`).join('|')));
		}
		// Resolve all 8 promises at once, resulting in an array of 8 times 50 elevation numbers.
		const elevations = (await Promise.all(promises)).flat();

		// Loop over the 400 elevation points add data points to newLine.
		for (let j = 0; j < elevations.length; j++) {
			// Check if elevation is higher and increment total ascent.
			if (elevations[j] > prevElevation) totalAscent += elevations[j] - prevElevation;
			prevElevation = elevations[j];

			// If point is a data point, add coords, elevation and cummulative length to newLine.
			if ((i + j) % ascentPointsPerDataPoint === 0) {
				newLine.coordinates.push([
					coords[i + j][0],
					coords[i + j][1],
					elevations[j],
					coords[i + j][2],
				]);
			}
		}
	}

	const dataTrack: Feature = {
		type: 'Feature',
		properties: {},
		geometry: newLine,
	};

	return {
		startPoint: displayTrack.geometry.coordinates[0],
		finishPoint: coords[coords.length - 1],
		distance: coords[coords.length - 1][2],
		elevation: totalAscent,
		displayTrack: displayTrack,
		dataTrack: dataTrack,
	};
};

export default routeParser;

// Function to grab multiple points elevation from SDFI Datafordeler.
// Make sure SDFI_USR and SDFI_PWD env variables are set.
async function fetchElevations(pointString: string) {
	// Base url.
	const url = new URL(
		'https://services.datafordeler.dk/DHMTerraen/DHMKoter/1.0.0/GEOREST/HentKoter'
	);

	// Add params.
	url.searchParams.append('username', process.env.SDFI_USR);
	url.searchParams.append('password', process.env.SDFI_PWD);
	url.searchParams.append('georef', 'EPSG:4326');

	// Workaround because the spaces gets converted to '+' in url.searchParams.append().
	url.search += (url.search ? '&' : '') + 'geop=' + pointString;

	// Get the response, convert to json and get the kote.
	// TODO: Implement error handling.
	const res = await fetch(url);
	if (!res.ok)
		console.log(res.status, res.statusText, await res.text(), '- function failed:', pointString);
	const json = await res.json();
	return json['HentKoterRespons']['data'].map(
		(d: { geop: string; kote: number }) => d.kote
	) as number[];
}

// TODO: Refactor code to use GraphQL API DHMHoejdekurver_Referencekurve0_25 using geometric filtering of the whole route as a LineString, like:
// where: {geometri: {crosses: {wkt: "LINESTRING(718345 6185123, 718365 6185123)", crs: 25832}}}
// Conversion to EPSG:25832 can be done with proj4.