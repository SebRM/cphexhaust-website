export default ({ env }) => ({
	upload: {
		config: {
			provider: '@strapi-community/strapi-provider-upload-google-cloud-storage',
			providerOptions: {
				bucketName: 'cet-website-uploads',
				publicFiles: true,
				uniform: false,
				serviceAccount: env('GCP_STORAGE_SERVICE_ACCOUNT', {}),
				baseUrl: 'https://storage.googleapis.com/cet-website-uploads',
				basePath: 'uploads',
			},
		},
	},
	//...
});
