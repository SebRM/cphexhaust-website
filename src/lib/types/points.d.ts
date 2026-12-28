import type { Feature, Point as GeojsonPoint } from 'geojson';

interface Point extends Feature<GeojsonPoint> {
	id?: string;
	type: 'Feature';
	editionIds?: string[]; // The editions it is shown in
	properties: {
		name: string;
		type: 'Bakkespurt' | 'Stævneplads' | 'Væskepost' | 'Parkering';
	};
	geometry: GeojsonPoint;
}
