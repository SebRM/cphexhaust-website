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
			nav: false,
			content: []
		}
	},
	maps: {
		adminLink: 'ruter/kort',
		emptyDocument: {
			order: -1,
			name: '',
			source: {}
		}
	},
	points: {
		adminLink: 'ruter/punkter',
		emptyDocument: {
			order: -1,
			type: 'Feature',
			properties: {
				name: 'string',
				type: ''
			},
			geometry: {}
		}
	}
} as const;
