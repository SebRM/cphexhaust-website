import type { Box, Layout, PageSize } from '#lib/types/layouts.js';
import { fromTile, toTile } from '#lib/functions/maps/tileGrid.ts';

export const pageSizes: Record<PageSize, { label: string; width: number; height: number }> = {
	'a4-portrait': { label: 'A4 stående', width: 210, height: 297 },
	'a4-landscape': { label: 'A4 liggende', width: 297, height: 210 },
	'a3-portrait': { label: 'A3 stående', width: 297, height: 420 },
	'a3-landscape': { label: 'A3 liggende', width: 420, height: 297 }
};

const EQUATOR = 40_075_016.686; // Metres
const DEFAULT_SCALE = 10_000;
const MIN_SCALE = 500;

export type MapView = Pick<Layout, 'pageSize' | 'scale' | 'center'>;

/** The scale is empty or too small while the user is typing it. */
export const getScale = ({ scale }: Pick<Layout, 'scale'>) => (scale >= MIN_SCALE ? scale : DEFAULT_SCALE);

/** Converts between positions on the map and mm on the page. The scale is exact in the middle of the page. */
export const createPageProjection = (view: MapView) => {
	const { width, height } = pageSizes[view.pageSize];
	const [lng, lat] = view.center;
	const scale = getScale(view);

	// The map is a square, where the whole world is 1 wide.
	const [centerX, centerY] = toTile(lng, lat, 0);
	const metresPerWorld = EQUATOR * Math.cos((lat * Math.PI) / 180);
	const mmPerWorld = (metresPerWorld * 1000) / scale;

	return {
		mmPerWorld,
		metresPerWorld,
		/** The position in the world of the top left corner of the page. */
		origin: [centerX - width / 2 / mmPerWorld, centerY - height / 2 / mmPerWorld] as [number, number],
		toPage: ([lng, lat]: number[]): [x: number, y: number] => {
			const [x, y] = toTile(lng, lat, 0);
			return [(x - centerX) * mmPerWorld + width / 2, (y - centerY) * mmPerWorld + height / 2];
		},
		fromPage: ([x, y]: [number, number]): [lng: number, lat: number] =>
			fromTile(centerX + (x - width / 2) / mmPerWorld, centerY + (y - height / 2) / mmPerWorld, 0)
	};
};

/** Whether no part of the element is on the page, eg. because a smaller page was chosen. */
export const isOutsidePage = ({ x, y, width, height }: Box, pageSize: PageSize) =>
	x >= pageSizes[pageSize].width || y >= pageSizes[pageSize].height || x + width <= 0 || y + height <= 0;
