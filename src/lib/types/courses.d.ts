import { FileMetadata } from './fileMetadata';
import type { OrderedDocument } from './general';
import type { PdfOptions } from './layouts.js';

export interface Course extends OrderedDocument {
	name: string; // F.eks. '6 km'
	editionIds?: string[]; // The editions it is a part of
	gpx: FileMetadata; // GPX filen for ruten (ikke påkrævet hvis kml uploades)
	kml: FileMetadata; // KML filen for ruten (ikke påkrævet hvis gpx uploades)
	pdf: FileMetadata; // PDF filen for ruten
	pdfOptions?: PdfOptions; // The choices from the last time the PDF was generated from a layout
	pdfGeneratedAt?: number | null; // UNIX Epoch Timestamp. Null if the user uploaded the PDF.

	// The following fields are generated when the user uploads a file and clicks "Beregn" in the admin interface.
	calculatedAt?: number; // UNIX Epoch Timestamp of the last calculation made
	distance?: number; // Distance in metres
	elevation?: number; // Elevation gain in metres
	displayTrack?: string; // A GEOJSON LineString representing the track to be displayed on the map.
	dataTrack?: string; // A GEOJSON LineString representing the track to be used for showing the elevation graph.
	startPoint?: number[]; // An array of numbers where 0: lng, 1: lat.
	finishPoint?: number[]; // An array of numbers where 0: lng, 1: lat.
}
