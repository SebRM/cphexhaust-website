import type { Feature, Point as GeojsonPoint } from 'geojson';

interface Point extends Feature<GeojsonPoint> {
	type: 'Feature';
	properties: {
		name: string;
		displayName?: string;
		type: 'Bakkespurt' | 'Stævneplads' | 'Væskepost' | 'Parkering';
	};
	geometry: GeojsonPoint;
}
