import type { FontName } from './composePage.ts';
import type { TextStyle } from '#lib/types/layouts.js';
import barlowBold from '#lib/assets/fonts/BarlowSemiCondensed-Bold.ttf?url';
import barlowRegular from '#lib/assets/fonts/BarlowSemiCondensed-Medium.ttf?url';
import robotoBold from '#lib/assets/fonts/Roboto-Bold.ttf?url';
import robotoRegular from '#lib/assets/fonts/Roboto-Regular.ttf?url';

// These fonts may be put on websites and in PDFs. Bahnschrift, which looks like Barlow, may not.
export const fontFamilies: { value: TextStyle['font']; label: string }[] = [
	{ value: 'barlow', label: 'Barlow' },
	{ value: 'roboto', label: 'Roboto' }
];

export const fontAddresses: Record<FontName, string> = {
	'barlow-regular': barlowRegular,
	'barlow-bold': barlowBold,
	'roboto-regular': robotoRegular,
	'roboto-bold': robotoBold
};

/** The name of the font in CSS. */
export const getFontFamily = (font: FontName) => `layout-${font}`;

/** Makes the fonts available on the page, so the preview uses exactly the same ones as the PDF. */
export const loadFonts = () => {
	for (const [name, address] of Object.entries(fontAddresses) as [FontName, string][]) {
		const family = getFontFamily(name);
		if ([...document.fonts].some((font) => font.family.replaceAll('"', '') === family)) continue;
		document.fonts.add(new FontFace(family, `url(${address})`));
	}
};
