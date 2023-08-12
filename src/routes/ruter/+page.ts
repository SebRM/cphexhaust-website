import type { PageLoad } from './$types';

export const load = (() => {
	return {
		routes: [
			{
				id: 6,
				name: '6 km',
				displayTrack: undefined,
				dataTrack: undefined,
			},
			{
				id: 12,
				name: '12 km',
				displayTrack: undefined,
				dataTrack: undefined,
			},
			{
				id: 21,
				name: '21 km',
				displayTrack: undefined,
				dataTrack: undefined,
			},
		],
		layers: [
			{
				name: 'osm',
			},
		],
	};
}) satisfies PageLoad;
