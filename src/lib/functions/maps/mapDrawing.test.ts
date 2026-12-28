import { describe, expect, test, vi } from 'vitest';
import { getBox, openMap } from './mapDrawing';
import { getTileBlocks, TILE_SIZE, type Bounds } from './tileGrid';

// A small map from OpenOrienteering Mapper: a black square of 1 x 1 cm (100 x 100 m), and a blue line and a text to the
// east of it.
const createMap = (georeferencing = 'spec') => `<?xml version="1.0" encoding="UTF-8"?>
<map xmlns="http://openorienteering.org/apps/mapper/xml/v2" version="9"><notes></notes>
<georeferencing scale="10000" declination="0" grivation="0"><projected_crs id="UTM"><${georeferencing} language="PROJ.4">+proj=utm +datum=WGS84 +zone=32</${georeferencing}><parameter>32 N</parameter><ref_point x="719000" y="6189000"/></projected_crs></georeferencing>
<colors count="2">
<color priority="0" name="Black" c="0" m="0" y="0" k="0.5" opacity="1"><cmyk method="custom"/><rgb method="cmyk" r="0.5" g="0.5" b="0.5"/></color>
<color priority="1" name="Blue" c="1" m="0" y="0" k="0" opacity="1"><cmyk method="custom"/><rgb method="cmyk" r="0" g="0.6" b="0.9"/></color>
</colors>
<barrier version="6" required="0.6.0">
<symbols count="4" id="test">
<symbol type="4" id="0" code="521" name="Building"><area_symbol inner_color="0" min_area="0" patterns="0"/></symbol>
<symbol type="2" id="1" code="304" name="Watercourse"><line_symbol color="1" line_width="300" join_style="2" cap_style="0"/></symbol>
<symbol type="8" id="2" code="1" name="Title"><text_symbol icon_text="A"><font family="Arial" size="4000"/><text color="0" line_spacing="1" paragraph_spacing="0" character_spacing="0"/></text_symbol></symbol>
<symbol type="4" id="3" code="522" name="Hidden" is_hidden="true"><area_symbol inner_color="1" min_area="0" patterns="0"/></symbol>
</symbols>
<parts count="1" current="0"><part name="default"><objects count="4">
<object type="1" symbol="0"><coords count="5">0 0;10000 0;10000 -10000;0 -10000;0 0 18;</coords></object>
<object type="1" symbol="1"><coords count="2">50000 0;60000 0;</coords></object>
<object type="4" symbol="2" h_align="0" v_align="0"><coords count="1">50000 0;</coords><text>TITLE</text></object>
<object type="1" symbol="3"><coords count="5">0 0;10000 0;10000 -10000;0 -10000;0 0 18;</coords></object>
</objects></part></parts>
</barrier>
</map>`;
const encode = (text: string) => new TextEncoder().encode(text);

describe('openMap', () => {
	test('lists the symbols that can be drawn', () => {
		expect(openMap(encode(createMap())).summary).toEqual({
			scale: 10_000,
			symbols: [
				{ id: '1', code: '304', name: 'Watercourse', count: 1 },
				{ id: '0', code: '521', name: 'Building', count: 1 }
			]
		});
	});

	test('files that cannot be used are rejected with an explanation', () => {
		vi.spyOn(console, 'error').mockImplementation(() => {});
		for (const content of ['', 'not a map', '<html></html>', '<map', '\xad\x0c']) {
			expect(() => openMap(encode(content))).toThrow('kunne ikke læses');
		}
		expect(() => openMap(encode(createMap('missing')))).toThrow('georefereret');
	});
});

describe('draw', () => {
	const map = openMap(encode(createMap()));
	const drawAll = (excludedSymbols: string[], bounds: Bounds) => {
		const drawing = map.draw(excludedSymbols);
		return getTileBlocks(bounds, 16, 16).map((block) => ({ block, ...drawing.drawBlock(block, bounds) }));
	};

	test('the bounds are those of the included symbols', () => {
		const [west, south, east, north] = map.draw(['1']).getBounds()!;
		// 100 metres in both directions
		expect((north - south) * 111_320).toBeGreaterThan(98);
		expect((north - south) * 111_320).toBeLessThan(107);
		expect((east - west) * 111_320 * Math.cos((south * Math.PI) / 180)).toBeLessThan(107);
		expect(map.draw([]).getBounds()![2]).toBeGreaterThan(east);
		expect(map.draw(['0', '1']).getBounds()).toBeUndefined();
	});

	test('black ink is drawn as neutral grey, and excluded symbols are not drawn', () => {
		const bounds = map.draw([]).getBounds()!;
		const all = drawAll([], bounds)
			.map(({ svg }) => svg)
			.join('');
		const withoutBuildings = drawAll(['0'], bounds)
			.map(({ svg }) => svg)
			.join('');
		expect(all).toContain('rgb(128, 128, 128)');
		expect(withoutBuildings).not.toContain('rgb(128, 128, 128)');
		expect(withoutBuildings).toContain('<path');
	});

	test('the map is placed where it belongs in the tiles', () => {
		const bounds = map.draw(['1']).getBounds()!;
		const [{ svg, left, top, right, bottom }] = drawAll(['1'], bounds);
		const [a, b, c, d, e, f] = /matrix\(([^)]*)\)/.exec(svg)![1].split(' ').map(Number);
		const toPixels = (x: number, y: number) => [a * x + c * y + e, b * x + d * y + f];

		// The corners of the square, which fills the area. It is slightly rotated, as UTM north isn't exactly up.
		for (const [x, y, pixelX, pixelY] of [
			[0, -1000, left, top],
			[1000, 0, right, bottom]
		]) {
			const position = toPixels(x, y);
			expect(Math.abs(position[0] - pixelX)).toBeLessThan((right - left) * 0.08);
			expect(Math.abs(position[1] - pixelY)).toBeLessThan((bottom - top) * 0.08);
		}
		expect(right).toBeLessThanOrEqual(4 * TILE_SIZE);
	});

	test('only what is visible is included in a block', () => {
		const drawing = map.draw([]);
		const bounds = drawing.getBounds()!;
		const blocks = getTileBlocks(bounds, 19, 19).map((block) => drawing.drawBlock(block, bounds).svg);
		expect(blocks.some((svg) => !svg.includes('<path'))).toBe(true);
		expect(blocks.some((svg) => svg.includes('<path'))).toBe(true);
	});
});

test('getBox includes curves, circles and the width of lines', () => {
	expect(getBox('<path d="M 0 -5 C 1 2 3 4 10 20.5" fill="red"/>')).toEqual([0, -5, 10, 20.5]);
	expect(getBox('<path d="M 0 0 L 10 10" stroke-width="2"/>')).toEqual([-4, -4, 14, 14]);
	expect(getBox('<circle cx="5" cy="-5" r="2"/>')).toEqual([3, -7, 7, -3]);
	expect(getBox('<g></g>')).toBeUndefined();
});
