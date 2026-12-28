import { addProtocol } from 'maplibre-gl';
import { FileSource, PMTiles, Protocol } from 'pmtiles';

let protocol: Protocol | undefined;

/** Lets MapLibre read tiles from PMTiles files with addresses starting with pmtiles://. Can be called several times. */
export const registerPmtiles = () => {
	if (!protocol) {
		protocol = new Protocol();
		addProtocol('pmtiles', protocol.tile);
	}
	return protocol;
};

let localFiles = 0;

/** Makes a file, which has not been uploaded yet, available to MapLibre. Returns the address of its tiles. */
export const addLocalPmtiles = (file: File) => {
	// The name identifies the file, so it must be different every time.
	const name = `local-${++localFiles}`;
	registerPmtiles().add(new PMTiles(new FileSource(new File([file], name))));
	return `pmtiles://${name}/{z}/{x}/{y}`;
};
