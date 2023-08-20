import routeParser from './routeParser';

import { readFile } from 'fs/promises';
import { DOMParser } from 'xmldom';
import tj from 'togeojson'; // Converts kml and gpx to geojson.
import { Feature, FeatureCollection } from 'geojson'; // GeoJson types.

const routeUpload = async (data) => {
	if (!data.id && !data.Navn && !data.Længde) return data; // If published.
	// Check if GPX and/or KML files exist and convert (preferebly KML) to GeoJson.
	let geojson: FeatureCollection;
	if (!data.KML && !data.GPX) throw Error('Route saved with neither KML or GPX file.');
	else if (!data.KML && data.GPX) geojson = await toGeoJSON(data.GPX);
	else geojson = await toGeoJSON(data.KML);

	// TODO: Convert GeoJson back to KML/GPX and upload.

	// Check that there is only one geometry in the file.
	const nFeatures = geojson.features.length;
	if (nFeatures !== 1) {
		throw new Error(`Input file must contain exactly one member feature. It contains ${nFeatures}`);
	}

	const newData = await routeParser(geojson.features[0] as Feature, data.meter_pr_punkt);
	return { ...data, ...newData };
};

export default routeUpload;

const toGeoJSON = async (fileId: number) => {
	const fileData = await (await fetch(`${process.env.URL}/api/upload/files/${fileId}`)).json();
	const filePath = 'public' + fileData.url;
	const ext = fileData.ext;

	const file = await readFile(filePath, { encoding: 'utf8' });
	const doc = new DOMParser().parseFromString(file, 'text/xml');
	if (ext === '.gpx') return tj.gpx(doc) as FeatureCollection;
	else if (ext === '.kml') return tj.kml(doc) as FeatureCollection;
	else throw Error(`Invalid file extention ${ext}`);
};
