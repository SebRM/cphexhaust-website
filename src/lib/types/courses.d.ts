import { FileMetadata } from './fileMetadata';
import type { OrderedDocument } from './general';

export interface Course extends OrderedDocument {
	name: string; // F.eks. '6 km'
	year: number; // F.eks. 2026
	active: boolean; // Whether the course is part of the current event.
	gpx: FileMetadata; // GPX filen for ruten (ikke påkrævet hvis kml uploades)
	kml: FileMetadata; // KML filen for ruten (ikke påkrævet hvis gpx uploades)
	pdf: FileMetadata; // PDF filen for ruten

	// The following fields are generated when the user uploads a file and clicks "Beregn" in the admin interface.
	calculatedAt?: number; // UNIX Epoch Timestamp of the last calculation made
	distance?: number; // Distance in metres
	elevation?: number; // Elevation gain in metres
	displayTrack?: string; // A GEOJSON LineString representing the track to be displayed on the map.
	dataTrack?: string; // A GEOJSON LineString representing the track to be used for showing the elevation graph.
	startPoint?: number[]; // An array of numbers where 0: lng, 1: lat.
	finishPoint?: number[]; // An array of numbers where 0: lng, 1: lat.
}
