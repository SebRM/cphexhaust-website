// Loaded only when a PDF is generated, because the PDF library is large.
import fontkit from '@pdf-lib/fontkit';
import {
	closePath,
	fill,
	lineTo,
	LineCapStyle,
	LineJoinStyle,
	moveTo,
	PDFDocument,
	PDFName,
	popGraphicsState,
	pushGraphicsState,
	rgb,
	setFillingColor,
	setGraphicsState,
	setLineCap,
	setLineJoin,
	setLineWidth,
	setStrokingColor,
	stroke,
	type PDFFont,
	type PDFImage
} from '@cantoo/pdf-lib';
import type { MapLayer } from '#lib/types/maps.js';
import { assertResponseOk } from '#lib/functions/assertResponseOk.ts';
import type { FontName, Shape } from './composePage.ts';
import { fontAddresses } from './fonts.ts';
import { pageSizes, type MapView } from './pageProjection.ts';
import { renderMap, type MapPiece } from './renderMap.ts';

const POINTS_PER_MM = 72 / 25.4;
const MAP_DPI = 300;
const MAP_QUALITY = 0.92;

const getColor = (hex: string) => {
	const value = parseInt(hex.slice(1), 16);
	return rgb((value >> 16) / 255, ((value >> 8) & 255) / 255, (value & 255) / 255);
};

const download = async (address: string) => {
	const response = await fetch(address);
	await assertResponseOk(response);
	return response.arrayBuffer();
};

const toJpeg = async ({ canvas }: MapPiece) => {
	const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, 'image/jpeg', MAP_QUALITY));
	if (!blob) throw new Error('Kortet er for stort til denne enhed. Prøv på en computer.');
	return blob.arrayBuffer();
};

interface DownloadedParts {
	map: { y: number; height: number; jpeg: ArrayBuffer }[];
	getFile: (address: string) => Promise<ArrayBuffer>;
}

/** Writes the shapes and the map to a PDF with one page. */
export const writePdf = async (view: MapView, shapes: Shape[], title: string, { map, getFile }: DownloadedParts) => {
	const { width: pageWidth, height: pageHeight } = pageSizes[view.pageSize];
	const pdf = await PDFDocument.create();
	pdf.registerFontkit(fontkit);
	pdf.setTitle(title, { showInWindowTitleBar: true });
	pdf.setLanguage('da-DK');

	const page = pdf.addPage([pageWidth * POINTS_PER_MM, pageHeight * POINTS_PER_MM]);

	// PDFs are measured from the bottom of the page.
	const toX = (x: number) => x * POINTS_PER_MM;
	const toY = (y: number) => (pageHeight - y) * POINTS_PER_MM;

	for (const { y, height, jpeg } of map) {
		page.drawImage(await pdf.embedJpg(jpeg), {
			x: 0,
			y: toY(y + height),
			width: toX(pageWidth),
			height: height * POINTS_PER_MM
		});
	}

	// Each font and image is only added once, even if it is used several times.
	const fonts = new Map<FontName, PDFFont>();
	const images = new Map<string, PDFImage>();
	for (const shape of shapes) {
		if (shape.type === 'text' && !fonts.has(shape.font)) {
			// The whole font is included, since the library fails to include only the letters that are used.
			// The preview doesn't use these features either, as the library can't place letters closer together.
			const features = { kern: false, liga: false };
			fonts.set(shape.font, await pdf.embedFont(await getFile(fontAddresses[shape.font]), { features }));
		}
		if (shape.type === 'image' && !images.has(shape.address)) {
			const file = await getFile(shape.address);
			const isPng = new Uint8Array(file)[0] === 0x89;
			images.set(shape.address, isPng ? await pdf.embedPng(file) : await pdf.embedJpg(file));
		}
	}

	const drawPath = (points: [number, number][], closed: boolean) => [
		...points.map(([x, y], i) => (i ? lineTo : moveTo)(toX(x), toY(y))),
		...(closed ? [closePath()] : [])
	];

	for (const shape of shapes) {
		if (shape.type === 'rect') {
			page.drawRectangle({
				x: toX(shape.x),
				y: toY(shape.y + shape.height),
				width: toX(shape.width),
				height: toX(shape.height),
				color: getColor(shape.color),
				borderColor: shape.edge && getColor(shape.edge.color),
				borderWidth: shape.edge ? toX(shape.edge.width) : 0
			});
		} else if (shape.type === 'line') {
			const state = PDFName.of(`Opacity${Math.round(shape.opacity * 100)}`);
			page.node.setExtGState(state, pdf.context.obj({ Type: 'ExtGState', CA: shape.opacity }));
			page.pushOperators(
				pushGraphicsState(),
				setGraphicsState(state),
				setStrokingColor(getColor(shape.color)),
				setLineWidth(toX(shape.width)),
				setLineCap(LineCapStyle.Round),
				setLineJoin(LineJoinStyle.Round),
				...drawPath(shape.points, false),
				stroke(),
				popGraphicsState()
			);
		} else if (shape.type === 'polygon') {
			page.pushOperators(pushGraphicsState());
			if (shape.edge) {
				page.pushOperators(
					setStrokingColor(getColor(shape.edge.color)),
					setLineWidth(toX(shape.edge.width)),
					setLineJoin(LineJoinStyle.Round),
					...drawPath(shape.points, true),
					stroke()
				);
			}
			page.pushOperators(
				setFillingColor(getColor(shape.color)),
				...drawPath(shape.points, true),
				fill(),
				popGraphicsState()
			);
		} else if (shape.type === 'image') {
			const image = images.get(shape.address)!;
			const scale = Math.min(shape.width / image.width, shape.height / image.height);
			const [width, height] = [image.width * scale, image.height * scale];
			page.drawImage(image, {
				x: toX(shape.x + (shape.width - width) / 2),
				y: toY(shape.y + (shape.height + height) / 2),
				width: toX(width),
				height: toX(height)
			});
		} else if (shape.text) {
			const font = fonts.get(shape.font)!;
			const size = toX(shape.size);
			const offset = { left: 0, center: 0.5, right: 1 }[shape.align] * font.widthOfTextAtSize(shape.text, size);
			page.drawText(shape.text, {
				x: toX(shape.x) - offset,
				y: toY(shape.y),
				size,
				font,
				color: getColor(shape.color)
			});
		}
	}

	return pdf.save();
};

/** Generates a PDF of the page. */
export const createPdf = async (
	view: MapView,
	shapes: Shape[],
	map: Pick<MapLayer, 'source' | 'tileFile'>,
	name: string
) => {
	const pieces = await renderMap(view, map, MAP_DPI);
	const jpegs: DownloadedParts['map'] = [];
	for (const piece of pieces) {
		jpegs.push({ y: piece.y, height: piece.height, jpeg: await toJpeg(piece) });
		piece.canvas.width = 0; // Frees the memory right away, which phones have little of
	}
	const bytes = await writePdf(view, shapes, name, { map: jpegs, getFile: download });
	return new File([bytes as Uint8Array<ArrayBuffer>], `${name}.pdf`, { type: 'application/pdf' });
};
