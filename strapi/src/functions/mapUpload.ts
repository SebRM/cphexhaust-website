import proj4 from 'proj4';
import sharp from 'sharp';
import { Storage } from '@google-cloud/storage';

// Define used projections.
const utm = '+proj=utm +zone=32';
const wgs84 = '+proj=longlat +ellps=WGS84 +datum=WGS84 +no_defs';

async function mapUpload(result) {
	// Store collection uid and the id of the resulting map.
	const uid = 'api::map.map';
	const mapId = result.id;

	// Get / calculate zoom levels for later.
	const minZoom = Math.max(result.minZoom, 14);
	const maxZoom = Math.min(result.maxZoom, 19);

	// Check if image has valid extention.
	const billedeExt = result['Billede'].ext;
	if (!['.jpg', '.jpeg', '.png', '.tif', '.tiff'].includes(billedeExt))
		throw new Error(`The image file extention ${billedeExt} is invalid.`);

	// Create an array of (the two) valid worldfile extentions based on image type.
	const acceptedWorldfiles = ['.wld'];
	if (billedeExt === '.jpg' || billedeExt === '.jpeg') acceptedWorldfiles.unshift('.jgw');
	else if (billedeExt === '.png') acceptedWorldfiles.unshift('.pgw');
	else if (billedeExt === '.tif' || billedeExt === '.tiff') acceptedWorldfiles.unshift('.tfw');

	// Check if worldfile has matching extention.
	if (!acceptedWorldfiles.includes(result['Worldfile'].ext))
		throw new Error(`The worldfile file extention ${result['Worldfile'].ext} is invalid.`);

	// Load worldfile and image.
	const worldfile = await (await fetch(result['Worldfile'].url)).text();
	const imageBuffer = await (await fetch(result['Billede'].url)).arrayBuffer();

	// Convert worldfile Buffer to array of numbers (one for each line, 6 total).
	const worldValues = worldfile
		.split('\n') // Split at new lines
		.map((line: string) => parseFloat(line)) // convert to float numbers.
		.slice(0, 6) as [number, number, number, number, number, number]; // Remove last and ensure type.

	// Get image dimensions
	const metadata = await sharp(imageBuffer).metadata();
	const imgWidth = metadata.width;
	const imgHeight = metadata.height;
	const bounds = getBounds(imgWidth, imgHeight, ...worldValues);

	// update the map with bounds, zoom levels, tile size and tile links.
	const XYZ = `https://storage.googleapis.com/${process.env.GCP_STORAGE_BUCKET}/tile/${result['Navn']}/{z}/{x}-{y}.png`;
	await strapi.entityService.update(uid, mapId, {
		data: {
			bounds: bounds,
			minZoom,
			maxZoom,
			tileSize: 256,
			XYZ,
		},
	});

	// Log status.
	console.log(
		`\x1b[34m\x1b[1mMAP UPLOAD: \x1b[0m\x1b[94mCalculated bounds and updated tile URL for map ${result.Navn}. Now generating map tiles.\x1b[97m`
	);

	// Storage object to upload tiles to GCP Storage Bucket
	const storage = new Storage({
		projectId: '',
		credentials: JSON.parse(process.env.GCP_STORAGE_SERVICE_ACCOUNT),
		retryOptions: {
			maxRetries: 15,
		},
	});
	// GCP Storage bucket name
	const bucketName = process.env.GCP_STORAGE_BUCKET;

	// For every zoom level between min and max, go through all
	// tiles betweem sw bounds corner and ne bounds corner.
	for (let z = minZoom; z <= maxZoom; z++) {
		// Get the tile x and y for both corners at this zoom level.
		const swTile = getTile(bounds[0], bounds[1], z);
		const neTile = getTile(bounds[2], bounds[3], z);

		// Make variables for the padding for this zoom level.
		let padX: number;
		let padY: number;
		let extended: Buffer;

		// Loop through every tile in the horizontal (x) direction.
		for (let x = swTile.xTile; x <= neTile.xTile; x++) {
			// Loop through every tile in the vertical (y) direction.
			for (let y = swTile.yTile; y >= neTile.yTile; y--) {
				// This code runs for every tile.
				const tileBounds = getTileBounds(x, y, z);
				const pixelBounds = tileBounds.map((val) => getPixelCoords(...val, ...worldValues));

				const left = Math.round(pixelBounds[0].xPixel);
				const top = Math.round(pixelBounds[0].yPixel);
				const width = Math.round(pixelBounds[3].xPixel - pixelBounds[0].xPixel);
				const height = Math.round(pixelBounds[3].yPixel - pixelBounds[0].yPixel);

				try {
					// For the first iteration of this zoom level, add padding around the image.
					if (x === swTile.xTile && y === swTile.yTile) {
						padX = width + 5;
						padY = height + 5;
						extended = await sharp(imageBuffer)
							.extend({
								top: padY,
								bottom: padY,
								left: padX,
								right: padX,
							})
							.toBuffer();
					}

					const tileBuffer = await sharp(extended)
						.extract({
							left: left + padX,
							top: top + padY,
							width: width,
							height: height,
						})
						.resize(256, 256, { fit: 'fill' })
						.png()
						.toBuffer();

					// Upload to GCP Storage.
					const file = storage.bucket(bucketName).file(`tile/${result['Navn']}/${z}/${x}-${y}.png`);
					file.save(tileBuffer, {
						predefinedAcl: 'publicRead',
					});
				} catch (err) {
					console.log({
						err,
						z,
						x,
						y,
						left,
						top,
						width,
						height,
					});
				}
			}
		}
	}
	// Log status.
	console.log(
		`\x1b[34m\x1b[1mMAP UPLOAD: \x1b[0m\x1b[94mFinished generating and uploading all map tiles for map ${result.Navn}. They may now be used between zoom levels ${minZoom} and ${maxZoom}. Available at ${XYZ}\x1b[97m`
	);
}

export default mapUpload;

// This function gets the bounds of the map image from it's width and height and the data in the worldfile.
function getBounds(
	imgWidth: number,
	imgHeight: number,
	A: number, // x-scale (width of a pixel in map units)
	D: number, // rotation about y-axis
	B: number, // should be equal to D and is unused when there is only rotation (no skew)
	E: number, // negative y-scale (height of a pixel in map units, typixally negative)
	C: number, // easting (x-coordinates of the center og the upper-left pixel)
	F: number // northing (y-coordinates of the center og the upper-left pixel)
) {
	// The image needs to not be skewed, only rotated. If it is skewed this will throw an error.
	if (B !== D) throw new Error('The provided image is skewed, as D is not equal to B.');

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
	const sw = proj4(utm, wgs84, [left, bottom]);
	const ne = proj4(utm, wgs84, [right, top]);

	// Make a single 'bounds' array from the points.
	const bounds = [...sw, ...ne];

	return bounds;
}

// This function gets the tile x and y coords from a longitude and latitude at some zoom level.
function getTile(lng: number, lat: number, zoom: number) {
	const n = Math.pow(2, zoom);

	const xTile = Math.floor(n * ((lng + 180) / 360));

	const latRad = lat * (Math.PI / 180);

	const yTile = Math.floor(
		(n * (1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI)) / 2
	);

	return { xTile, yTile };
}

// Gets longitude from a tile x value and n=2^z.
function lng(x: number, n: number) {
	return (x / n) * 360 - 180;
}

// Gets latitude from a tile y value and n=2^z.
function lat(y: number, n: number) {
	const latRad = Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n)));
	return (latRad * 180) / Math.PI;
}

// This function gets the bounds of a tile in pixel coordinates from its x, y and zoom using lng() and lat().
function getTileBounds(x: number, y: number, z: number) {
	const n = Math.pow(2, z);

	const nw = proj4(wgs84, utm, [lng(x, n), lat(y, n)]) as [number, number];
	const ne = proj4(wgs84, utm, [lng(x + 1, n), lat(y, n)]) as [number, number];
	const sw = proj4(wgs84, utm, [lng(x, n), lat(y + 1, n)]) as [number, number];
	const se = proj4(wgs84, utm, [lng(x + 1, n), lat(y + 1, n)]) as [number, number];

	return [nw, ne, sw, se];
}

// This function gets the pixel coordinates of a point on the image from its UTM coordinates.
function getPixelCoords(
	easting: number,
	northing: number,
	A: number,
	D: number,
	B: number,
	E: number,
	C: number,
	F: number
) {
	// The angle of rotation can be found as below. This assumes D and B are equal and there is no skew.
	const angle = Math.atan2(D, A);

	// Calculate the x and y coords relative to the topleft corner (C,F)
	const x = easting - C;
	const y = northing - F;

	// Use matrix multiplication with a rotation matrix to get the point rotated by the angle counter clockwise.
	// This is equivalent to the points x and y components along the edge of the image.
	const xRotated = x * Math.cos(angle) + y * Math.sin(angle);
	const yRotated = -x * Math.sin(angle) + y * Math.cos(angle);

	// Get pixel coords by dividing by pixel width.
	const xPixel = xRotated / A;
	const yPixel = yRotated / E;

	return { xPixel, yPixel };
}
