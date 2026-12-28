import proj4 from 'proj4';
import { proj4ForEpsg, type MapCrs } from '#lib/vendor/panmap/index.ts';

// Converts between positions in a map file and on the globe.
export interface Georeference {
	/** The position in the map file (0.01 mm, y points down) of a longitude and latitude. */
	toMap: (lng: number, lat: number) => [number, number];
	/** The longitude and latitude of a position in the map file. */
	toLngLat: (x: number, y: number) => [number, number];
}

/** Throws an error with a message to the user if the map file doesn't say where in the world it is. */
export const createGeoreference = (crs: MapCrs | undefined): Georeference => {
	const { scale, projected } = crs ?? {};
	const { spec, parameter, refPoint } = projected ?? {};

	// Coordinate systems are given by a description which proj4 understands, or by an EPSG code. In files from
	// OpenOrienteering Mapper the parameter can also be something else, such as "32 N".
	const epsg = (spec ? /epsg:(\d+)/i.exec(spec.value) : /^([1-9]\d*)$/.exec(parameter ?? ''))?.[1];

	if (!scale || !refPoint || (!spec && !epsg)) {
		throw new Error(
			'Kortet er ikke georefereret. Vælg et koordinatsystem (f.eks. UTM zone 32) i OCAD eller OpenOrienteering Mapper.'
		);
	}

	const definition = epsg ? proj4ForEpsg(epsg) : spec?.value;
	if (!definition) {
		throw new Error(`Kortets koordinatsystem${epsg ? ` (EPSG:${epsg})` : ''} understøttes ikke. Brug UTM eller DKTM.`);
	}
	const projection = proj4(definition, 'WGS84');

	// The same calculation as in OpenOrienteering Mapper (Georeferencing::updateTransformation). The reference point on the
	// map is in millimetres. The grid scale factor in the file already includes the auxiliary scale factor.
	const metresPerUnit = (scale * (crs?.gridScaleFactor ?? 1)) / 100_000;
	const angle = ((crs?.grivation ?? 0) * Math.PI) / 180;
	const [cos, sin] = [Math.cos(angle), Math.sin(angle)];
	const [refX, refY] = [(crs?.refPoint?.x ?? 0) * 100, (crs?.refPoint?.y ?? 0) * 100];

	return {
		toMap: (lng, lat) => {
			const [easting, northing] = projection.inverse([lng, lat]);
			const x = (easting - refPoint.x) / metresPerUnit;
			const y = (northing - refPoint.y) / metresPerUnit;
			return [x * cos - y * sin + refX, -(x * sin + y * cos) + refY];
		},
		toLngLat: (mapX, mapY) => {
			const x = (mapX - refX) * metresPerUnit;
			const y = -(mapY - refY) * metresPerUnit;
			const [lng, lat] = projection.forward([x * cos + y * sin + refPoint.x, -x * sin + y * cos + refPoint.y]);
			return [lng, lat];
		}
	};
};
