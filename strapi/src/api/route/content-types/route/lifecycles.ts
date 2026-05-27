import routeUpload from '../../../../functions/routeUpload';

export default {
	async beforeCreate(event) {
		event.params.data = await routeUpload(event.params.data);
	},
	async beforeUpdate(event) {
		//console.log(event['model']['attributes']);
		event.params.data = await routeUpload(event.params.data);
	},
};
