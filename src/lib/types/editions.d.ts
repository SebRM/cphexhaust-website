import type { OrderedDocument } from './general.js';

/** A race, or anything else with its own routes. The first one in the list is considered the newest. */
export interface Edition extends OrderedDocument {
	name: string; // F.eks. '2026'
	date: string; // String date in yyyy-mm-dd format, or empty
	startTime: string; // String time in 24h HH:mm or HH:mm:ss format, or empty
	sportstiming: string; // Event ID at Sportstiming, or empty
	bounds?: [number, number, number, number] | null; // The area shown in the route viewer. Fitted to the routes if missing.
}
