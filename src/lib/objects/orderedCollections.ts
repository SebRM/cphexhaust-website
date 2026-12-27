export const orderedCollections: Record<string, { adminLink: string; emptyDocument: object }> = {
	courses: {
		adminLink: 'ruter',
		emptyDocument: {
			order: -1,
			name: '',
			year: '',
			gpx: {},
			kml: {},
			pdf: {}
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
			properties: {
				name: '',
				type: ''
			},
			geometry: {
				type: 'Point',
				coordinates: []
			}
		}
	}
} as const;
