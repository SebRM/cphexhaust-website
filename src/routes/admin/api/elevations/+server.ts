import { json } from '@sveltejs/kit';
import { getElevations } from '#lib/server/elevations.ts';

// Keeps requests well below the server's default limit of 512 KB.
const MAX_POINTS = 2000;

const isPoint = (point: unknown): point is [number, number] =>
	Array.isArray(point) && point.length === 2 && point.every(Number.isFinite);

// Returns the terrain elevation for each of the given [lng, lat] points.
export async function POST({ request }) {
	const { points } = await request.json();

	if (!Array.isArray(points) || points.length === 0 || points.length > MAX_POINTS || !points.every(isPoint)) {
		return json({ error: `Supply between 1 and ${MAX_POINTS} points as [lng, lat]` }, { status: 400 });
	}

	try {
		return json({ elevations: await getElevations(points) });
	} catch (error) {
		console.error('Could not get elevations:', error);
		return json({ error: error instanceof Error ? error.message : String(error) }, { status: 502 });
	}
}
