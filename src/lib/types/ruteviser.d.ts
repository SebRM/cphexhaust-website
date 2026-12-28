import type { Course } from './courses.js';
import type { MapLayer } from './maps.js';
import type { Point } from './points.js';

export interface RuteviserData {
	editions: { id: string; name: string }[]; // Those that visitors can choose, newest first
	edition?: string; // The id of the edition that the other data belongs to. Undefined if there is nothing to show.
	bounds?: [number, number, number, number]; // lng_west, lat_south, lng_east, lat_north
	courses: Course[];
	maps: MapLayer[];
	points: Point[];
}
