export const orderedCollections: Record<string, { danish: string; emptyDocument: object }> = {
	courses: {
		danish: 'ruter',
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
		danish: 'sider',
		emptyDocument: {
			order: -1,
			title: '',
			slug: '',
			nav: false,
			content: []
		}
	}
} as const;
