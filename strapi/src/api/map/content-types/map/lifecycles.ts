import mapUpload from '../../../../functions/mapUpload';

export default {
	async afterCreate(event) {
		if (event.result['Billede'] && event.result['Worldfile']) {
			try {
				mapUpload(event.result);
			} catch (error) {
				console.log('Error during map upload: ', error);
			}
		}
	},
	async afterUpdate(event) {
		if (event.result['Billede'] && event.result['Worldfile']) {
			try {
				mapUpload(event.result);
			} catch (error) {
				console.log('Error during map upload: ', error);
			}
		}
	},
};
