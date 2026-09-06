declare module 'togpx' {
	import { FeatureCollection } from 'geojson';

	const togpx: (geojson: FeatureCollection) => string;

	export default togpx;
}
