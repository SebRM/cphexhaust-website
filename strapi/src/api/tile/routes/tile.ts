export default {
	routes: [
		{
			method: 'GET',
			path: '/tile/:m/:z/:x-:y.png',
			handler: 'tile.find',
			config: {
				policies: [],
				middlewares: [],
			},
		},
	],
};
