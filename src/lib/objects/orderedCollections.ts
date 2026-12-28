export const orderedCollections: Record<string, { adminLink: string; emptyDocument: object }> = {
	courses: {
		adminLink: 'ruter',
		emptyDocument: {
			order: -1,
			name: '',
			editionIds: [],
			gpx: {},
			kml: {},
			pdf: {}
		}
	},
	// Only created and deleted by server/editions.ts, since other documents refer to them.
	editions: {
		adminLink: 'generelt/udgaver',
		emptyDocument: {
			order: -1,
			name: '',
			date: '',
			startTime: '',
			sportstiming: '',
			bounds: null
		}
	},
	pages: {
		adminLink: 'sider',
		emptyDocument: {
			order: -1,
			title: '',
			slug: '',
			description: '',
			nav: false,
			content: []
		}
	},
	maps: {
		adminLink: 'ruter/kort',
		emptyDocument: {
			order: -1,
			name: '',
			editionIds: [],
			source: {
				type: 'raster',
				tiles: [],
				tileSize: 256
			}
		}
	},
	points: {
		adminLink: 'ruter/punkter',
		emptyDocument: {
			order: -1,
			type: 'Feature',
			editionIds: [],
			properties: {
				name: '',
				type: ''
			},
			geometry: {
				type: 'Point',
				coordinates: []
			}
		}
	},
	layouts: {
		adminLink: 'ruter/layouts',
		emptyDocument: {
			order: -1,
			name: '',
			pageSize: 'a4-landscape',
			scale: 10_000,
			center: [12.5025, 55.805], // Geel Skov, where the race is held
			elements: []
		}
	}
} as const;
