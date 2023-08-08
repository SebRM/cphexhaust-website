<script lang="ts">
	import { onMount } from 'svelte';
	import maplibregl from 'maplibre-gl';
	import proj4 from 'proj4';

	const imgWidth = 8306;
	const imgHeight = 3568;
	const A = 0.422873216; // x-scale (width of a pixel in map units)
	const E = -0.422873216; // negative y-scale (height of a pixel in map units, typixally negative)
	const C = 717453.0339; // left   (x-coordinates of the center og the upper-left pixel)
	const F = 6190626.719; // top    (y-coordinates of the center og the upper-left pixel)

	const bottom = F + imgHeight * E;
	const right = C + imgWidth * A;

	const utm = '+proj=utm +zone=32';
	const wgs84 = '+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs';

	const sw = new maplibregl.LngLat(...(proj4(utm, wgs84, [C, bottom]) as [number, number]));
	const ne = new maplibregl.LngLat(...(proj4(utm, wgs84, [right, F]) as [number, number]));

	const bounds = new maplibregl.LngLatBounds(sw, ne);

	let mapObj: HTMLElement;

	onMount(() => {
		mapObj.style.aspectRatio = `${imgWidth * A} / ${imgHeight * -E}`;

		const map = new maplibregl.Map({
			container: 'map',
			style: {
				version: 8,
				sources: {
					openstreetmap: {
						type: 'raster',
						tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
						tileSize: 256,
					},
				},
				layers: [
					{
						id: 'openstreetmap',
						type: 'raster',
						source: 'openstreetmap',
						minzoom: 0,
						maxzoom: 20,
					},
				],
			},
			maxBounds: bounds,
		});

		map.on('load', function () {
			//map.fitBounds(bounds, { padding: 10, maxZoom: 17 });
			map.setMinZoom(map.getZoom());
			console.log({ map: map.getBounds(), mine: bounds }); // This logs two different values. Why?

			map.addLayer({
				id: 'bounds',
				type: 'line',
				source: {
					type: 'geojson',
					data: {
						type: 'Feature',
						geometry: {
							type: 'Polygon',
							coordinates: [
								[
									[sw.lng, sw.lat],
									[sw.lng, ne.lat],
									[ne.lng, ne.lat],
									[ne.lng, sw.lat],
									[sw.lng, sw.lat],
								],
							],
						},
					},
				} as never,
				layout: {},
				paint: {
					'line-color': 'red',
					'line-width': 2,
				},
			});
		});
	});
</script>

<div id="map" bind:this={mapObj} />

<style>
	#map {
		aspect-ratio: 16 / 9;
	}
</style>
