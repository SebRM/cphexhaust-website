import routeUpload from '../../../../functions/routeUpload';

export default {
	async beforeCreate(event) {
		event.params.data = await routeUpload(event.params.data);
	},
	async beforeUpdate(event) {
		event.params.data = await routeUpload(event.params.data);
	},
};
