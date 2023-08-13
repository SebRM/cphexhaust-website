import turf from 'turf'; // to calculate distances and interpolate points.
import { Feature, LineString, Position } from 'geojson';

const routeParser = async (displayTrack: Feature, mPerPoint = 5) => {
	if (displayTrack.type !== 'Feature' || displayTrack.geometry.type !== 'LineString')
		throw Error(
			`Invalid route file, feature is not of type LineString, rather ${displayTrack.geometry.type}`
		);

	// The input LineString
	const line: LineString = displayTrack.geometry;

	// The output LineString.
	const newLine: LineString = {
		type: 'LineString',
		coordinates: [],
	};

	// Counter for cummulative length.
	let cummulativeLength = 0;

	// Counter for total ascent.
	let totalAscent = 0;
	let prevElevation = await fetchElevation(line.coordinates[0]);

	// Runs a loop for every point along the LineString.
	const len = line.coordinates.length - 1;
	for (let i = 0; i < len; i++) {
		// Get start and end point of this segment.
		const start = turf.point(line.coordinates[i]);
		const end = turf.point(line.coordinates[i + 1]);

		// Get the segment and its length.
		const seg = turf.lineString([start.geometry.coordinates, end.geometry.coordinates]);
		const segLength = turf.distance(start, end, 'meters');

		// Loop to add additional points every mPerPoint metres.
		for (let j = 0; j < segLength; j += mPerPoint) {
			const interpolatedPoint = turf.along(seg, j, 'meters');

			// Grab elevation from SDFI.
			const elevation = await fetchElevation(interpolatedPoint.geometry.coordinates);

			// Check if elevation is higher and increment total ascent.
			if (elevation > prevElevation) totalAscent += elevation - prevElevation;
			prevElevation = elevation;

			// Add the coordinates along with elevation and cummulative length to the output LineString.
			newLine.coordinates.push([
				...interpolatedPoint.geometry.coordinates,
				elevation,
				cummulativeLength + j,
			]);
		}
		// Add current seg length to cummulative length.
		cummulativeLength += segLength;
	}

	// Make sure the last point of the input LineString is also in the output LineString.
	const lastPoint = line.coordinates[len];
	const elevationLast = await fetchElevation(lastPoint);
	newLine.coordinates.push([...lastPoint, elevationLast, cummulativeLength]);

	const dataTrack: Feature = {
		type: 'Feature',
		properties: {},
		geometry: newLine,
	};

	return {
		startPoint: JSON.stringify(displayTrack.geometry.coordinates[0]),
		finishPoint: JSON.stringify(lastPoint),
		distance: cummulativeLength,
		elevation: totalAscent,
		displayTrack: JSON.stringify(displayTrack),
		dataTrack: JSON.stringify(dataTrack),
	};
};

export default routeParser;

// Function to grab a points elevation from SDFI Datafordeler.
// Make sure SDFI_USR and SDFI_PWD env variables are set.
async function fetchElevation(coords: Position): Promise<number> {
	// Base url.
	const url = new URL(
		'https://services.datafordeler.dk/DHMTerraen/DHMKoter/1.0.0/GEOREST/HentKoter'
	);

	// Add params.
	url.searchParams.append('username', process.env.SDFI_USR);
	url.searchParams.append('password', process.env.SDFI_PWD);
	url.searchParams.append('georef', 'EPSG:4326');

	// Workaround because the space gets converted to a '+' in url.searchParams.append().
	const pointString = `POINT(${coords[0]} ${coords[1]})`;
	url.search += (url.search ? '&' : '') + 'geop=' + pointString;

	// Get the response, convert to json and get the kote.
	// TODO: Implement error handling.
	const res = await fetch(url);
	const json = await res.json();
	return json['HentKoterRespons']['data'][0]['kote'];
}
