<script lang="ts">
	import { onMount } from 'svelte';
	import maplibregl from 'maplibre-gl';
	import proj4 from 'proj4';

	const imgWidth = 8306;
	const imgHeight = 3568;
	const A = 0.422873216; //   x-scale (width of a pixel in map units)
	const D = 0.021421833; //   rotation about y-axis
	//    B                     should be equal to D and is unused when there is only rotation (no skew)
	const E = -0.422873216; //  negative y-scale (height of a pixel in map units, typixally negative)
	const C = 717453.0339; //   easting (x-coordinates of the center og the upper-left pixel)
	const F = 6190626.719; //   northing (y-coordinates of the center og the upper-left pixel)

	// The angle of rotation can be found as below. This assumes D and B are equal and there is no skew.
	const angle = Math.atan2(D, A);

	// Simply get the width and height of the image in map units.
	const width = imgWidth * A;
	const height = imgHeight * -E;

	// Calculate x and y components of the top right corner point.
	const top = F + Math.sin(angle) * width;
	const right = C + Math.cos(angle) * width;

	// Do the same for bottom left corner.
	const bottom = F - Math.cos(angle) * height;
	const left = C + Math.sin(angle) * height;

	// Convert the top-right and bottom-left corners to lat/long coords.
	const utm = '+proj=utm +zone=32';
	const wgs84 = '+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs';
	const sw = new maplibregl.LngLat(...(proj4(utm, wgs84, [left, bottom]) as [number, number]));
	const ne = new maplibregl.LngLat(...(proj4(utm, wgs84, [right, top]) as [number, number]));

	// Define the bounds
	const bounds = new maplibregl.LngLatBounds(sw, ne);

	const n = Math.pow(2, 11);
	const x_tile = n * ((sw.lng + 180) / 360);
	//prettier-ignore
	const y_tile = n * (1 - (Math.log(Math.tan(sw.lat * (Math.PI / 180)) + (1 / Math.cos(sw.lat * (Math.PI/180)))) / Math.PI)) / 2;

	console.log({ x_tile, y_tile });

	// Bound to the element to set aspect ratio
	let mapObj: HTMLElement;

	onMount(() => {
		mapObj.style.aspectRatio = `${width} / ${height}`;

		// Initiate map with settings and OSM layer.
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

		// Set min zoom when map loads to avoid problem with zoom responsibility if zoomed the wrong way.
		map.on('load', function () {
			map.setMinZoom(map.getZoom());
		});
	});
</script>

<div id="map" bind:this={mapObj} />

<style>
	#map {
		aspect-ratio: 16 / 9;
	}
</style>
