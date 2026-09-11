const maps = [
	{
		id: 14,
		attributes: {
			Navn: 'Orienteringskort',
			XYZ: 'https://storage.googleapis.com/cet-website-uploads/tile/Orienteringskort/{z}/{x}-{y}.png',
			minZoom: 13,
			maxZoom: 19,
			tileSize: 256,
			createdAt: '2024-02-14T09:12:30.000Z',
			updatedAt: '2024-02-14T10:47:37.000Z',
			publishedAt: '2024-02-14T09:37:53.000Z',
			bounds: [12.479273080323184, 55.79874449426595, 12.526552751715208, 55.811752325793066],
			Billede: {
				data: {
					id: 62,
					attributes: {
						name: 'Rutekort 2024.png',
						alternativeText: null,
						caption: null,
						width: 7017,
						height: 3420,
						formats: {
							large: {
								ext: '.png',
								url: 'https://storage.googleapis.com/cet-website-uploads/uploads/large_Rutekort_2024_553e6a98a3/large_Rutekort_2024_553e6a98a3.png',
								hash: 'large_Rutekort_2024_553e6a98a3',
								mime: 'image/png',
								name: 'large_Rutekort 2024.png',
								path: null,
								size: 1050.43,
								width: 1000,
								height: 487
							},
							small: {
								ext: '.png',
								url: 'https://storage.googleapis.com/cet-website-uploads/uploads/small_Rutekort_2024_553e6a98a3/small_Rutekort_2024_553e6a98a3.png',
								hash: 'small_Rutekort_2024_553e6a98a3',
								mime: 'image/png',
								name: 'small_Rutekort 2024.png',
								path: null,
								size: 311.93,
								width: 500,
								height: 244
							},
							medium: {
								ext: '.png',
								url: 'https://storage.googleapis.com/cet-website-uploads/uploads/medium_Rutekort_2024_553e6a98a3/medium_Rutekort_2024_553e6a98a3.png',
								hash: 'medium_Rutekort_2024_553e6a98a3',
								mime: 'image/png',
								name: 'medium_Rutekort 2024.png',
								path: null,
								size: 644.52,
								width: 750,
								height: 366
							},
							thumbnail: {
								ext: '.png',
								url: 'https://storage.googleapis.com/cet-website-uploads/uploads/thumbnail_Rutekort_2024_553e6a98a3/thumbnail_Rutekort_2024_553e6a98a3.png',
								hash: 'thumbnail_Rutekort_2024_553e6a98a3',
								mime: 'image/png',
								name: 'thumbnail_Rutekort 2024.png',
								path: null,
								size: 80.69,
								width: 245,
								height: 119
							}
						},
						hash: 'Rutekort_2024_553e6a98a3',
						ext: '.png',
						mime: 'image/png',
						size: 2163.91,
						url: 'https://storage.googleapis.com/cet-website-uploads/uploads/Rutekort_2024_553e6a98a3/Rutekort_2024_553e6a98a3.png',
						previewUrl: null,
						provider: '@strapi-community/strapi-provider-upload-google-cloud-storage',
						provider_metadata: null,
						createdAt: '2024-02-14T09:12:01.000Z',
						updatedAt: '2024-02-24T12:25:32.000Z'
					}
				}
			},
			Worldfile: {
				data: {
					id: 61,
					attributes: {
						name: 'Rutekort 2024.pgw',
						alternativeText: null,
						caption: null,
						width: null,
						height: null,
						formats: null,
						hash: 'Rutekort_2024_53c465df03',
						ext: '.pgw',
						mime: 'application/octet-stream',
						size: 0.09,
						url: 'https://storage.googleapis.com/cet-website-uploads/uploads/Rutekort_2024_53c465df03/Rutekort_2024_53c465df03.pgw',
						previewUrl: null,
						provider: '@strapi-community/strapi-provider-upload-google-cloud-storage',
						provider_metadata: null,
						createdAt: '2024-02-14T09:11:47.000Z',
						updatedAt: '2024-02-24T13:37:53.000Z'
					}
				}
			}
		}
	},
	{
		id: 1,
		attributes: {
			Navn: 'OpenStreetMap',
			XYZ: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
			minZoom: 0,
			maxZoom: 20,
			tileSize: 256,
			createdAt: '2023-08-09T12:43:18.000Z',
			updatedAt: '2023-08-10T14:03:18.000Z',
			publishedAt: '2023-08-09T12:43:52.000Z',
			bounds: null,
			Billede: {
				data: null
			},
			Worldfile: {
				data: null
			}
		}
	},
	{
		id: 4,
		attributes: {
			Navn: 'OpenTopoMap',
			XYZ: 'https://tile.opentopomap.org/{z}/{x}/{y}.png',
			minZoom: 0,
			maxZoom: 20,
			tileSize: 256,
			createdAt: '2023-08-20T15:22:53.000Z',
			updatedAt: '2024-02-22T18:56:36.000Z',
			publishedAt: '2024-02-22T18:56:36.000Z',
			bounds: null,
			Billede: {
				data: null
			},
			Worldfile: {
				data: null
			}
		}
	},
	{
		id: 3,
		attributes: {
			Navn: 'GeoDanmark Ortofoto',
			XYZ: 'https://services.datafordeler.dk/GeoDanmarkOrto/orto_foraar_webm/1.0.0/WMTS?username=WNGJLETIUM&password=v9Ti_D_0W3p8tV.hG4&SERVICE=WMTS&REQUEST=GetTile&TILEMATRIXSET=DFD_GoogleMapsCompatible&TILEMATRIX={z}&TILEROW={y}&TILECOL={x}&FORMAT=image%2Fjpeg&STYLE=default&VERSION=1.0.0&Layer=orto_foraar_webm',
			minZoom: 0,
			maxZoom: 20,
			tileSize: 256,
			createdAt: '2023-08-20T15:17:05.000Z',
			updatedAt: '2023-08-20T15:17:08.000Z',
			publishedAt: '2023-08-20T15:17:08.000Z',
			bounds: null,
			Billede: {
				data: null
			},
			Worldfile: {
				data: null
			}
		}
	},
	{
		id: 5,
		attributes: {
			Navn: 'Google Road',
			XYZ: 'https://mt1.google.com/vt/lyrs=r&x={x}&y={y}&z={z}',
			minZoom: 0,
			maxZoom: 20,
			tileSize: 256,
			createdAt: '2023-08-20T15:28:26.000Z',
			updatedAt: '2023-08-20T15:28:28.000Z',
			publishedAt: '2023-08-20T15:28:28.000Z',
			bounds: null,
			Billede: {
				data: null
			},
			Worldfile: {
				data: null
			}
		}
	},
	{
		id: 6,
		attributes: {
			Navn: 'Google Satellite',
			XYZ: 'https://mt1.google.com/vt/lyrs=s&x={x}&y={y}&z={z}',
			minZoom: 0,
			maxZoom: 20,
			tileSize: 256,
			createdAt: '2023-08-20T15:28:51.000Z',
			updatedAt: '2023-08-20T15:28:51.000Z',
			publishedAt: '2023-08-20T15:28:51.000Z',
			bounds: null,
			Billede: {
				data: null
			},
			Worldfile: {
				data: null
			}
		}
	},
	{
		id: 7,
		attributes: {
			Navn: 'Google Hybrid',
			XYZ: 'https://mt1.google.com/vt/lyrs=y&x={x}&y={y}&z={z}',
			minZoom: 0,
			maxZoom: 20,
			tileSize: 256,
			createdAt: '2023-08-20T15:29:03.000Z',
			updatedAt: '2023-08-20T15:29:04.000Z',
			publishedAt: '2023-08-20T15:29:04.000Z',
			bounds: null,
			Billede: {
				data: null
			},
			Worldfile: {
				data: null
			}
		}
	}
];
// Generate points layer
// svelte-ignore state_referenced_locally
const output = maps.map((e) => {
	return {
		type: 'raster',
		minzoom: e.attributes.minZoom,
		maxzoom: e.attributes.maxZoom,
		tiles: [e.attributes.XYZ]
	};
});

import { writeFile } from 'node:fs/promises';
await writeFile('output.json', JSON.stringify(output), 'utf8');
