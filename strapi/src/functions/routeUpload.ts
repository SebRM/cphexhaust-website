import routeParser from './routeParser';

import { DOMParser } from 'xmldom';
import tj from 'togeojson'; // Converts kml and gpx to geojson.
import { Feature, FeatureCollection } from 'geojson'; // GeoJson types.

const routeUpload = async (data) => {
	console.log({ ...data });

	// On a publish event, the data object contains no id or Navn, so skip the route upload and return the data as is, to avoid errors.
	if (!data.id && !data.Navn) return data;

	// Check if GPX and/or KML files exist and convert (preferably KML) to GeoJson.
	let geojson: FeatureCollection;
	if (!data.KML && !data.GPX) throw Error('Route saved with neither KML or GPX file.');
	else if (!data.KML && data.GPX) geojson = await toGeoJSON(data.GPX);
	else geojson = await toGeoJSON(data.KML);

	// Convert GeoJson back to KML/GPX and upload.
	if (!data.KML) to('kml', geojson, data.Navn);
	if (!data.GPX) to('gpx', geojson, data.Navn);

	// Check that there is only one geometry in the file.
	const nFeatures = geojson.features.length;
	if (nFeatures !== 1) {
		throw new Error(`Input file must contain exactly one member feature. It contains ${nFeatures}`);
	}

	const newData = await routeParser(
		geojson.features[0] as Feature, 
		data.meter_pr_punkt, 
		data.stigningspunkter_pr_datapunkt, 
		data.calculate
	);
	
	return { ...data, ...newData };
};

export default routeUpload;

const toGeoJSON = async (fileId: number) => {
	const fileData = await (
		await fetch(`http://${process.env.HOST}:${process.env.PORT}/api/upload/files/${fileId}`)
	).json();
	const file = await (await fetch(fileData.url)).text();
	const ext = fileData.ext;

	const doc = new DOMParser().parseFromString(file, 'text/xml');
	if (ext === '.gpx') return tj.gpx(doc) as FeatureCollection;
	else if (ext === '.kml') return tj.kml(doc) as FeatureCollection;
	else throw Error(`Invalid file extention ${ext}`);
};

// Converts geojson to kml or gpx and uploads it.
const to = async (format: 'kml' | 'gpx', geojson: FeatureCollection, name: string) => {
	// Dynamically import togpx or tokml
	const { default: tofile } = await import(`to${format}`);
	// Convert geojson to gpx/kml string
	const str = tofile(geojson);
	// Create blob from the string
	const file = new Blob([str], {
		type: 'application/' + format === 'kml' ? 'vnd.google-earth.kml+xml' : 'gpx+xml',
	});

	// Wrap in form object to send over http
	const form = new FormData();
	form.append('files', file, `${name}.${format}`);

	// Upload
	const res = await fetch(`http://${process.env.HOST}:${process.env.PORT}/api/upload`, {
		method: 'post',
		body: form,
	});

	//console.log(res.body);
};
