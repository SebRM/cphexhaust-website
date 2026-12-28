# panmap (modified)

Reads orienteering maps from OCAD (`.ocd`, version 10 and later) and OpenOrienteering Mapper (`.omap`, `.xmap`), and draws them as SVG. Used to make map tiles in the admin panel.

This is a modified part of [panmap](https://github.com/kiwirm/panmap) 0.7.0 by Ryan Moore, licensed under the GNU Affero General Public License, version 3 or later (see `LICENSE`). Everything that is not needed to read and draw maps has been left out. The translation of Mapper's symbols in `dashes.ts` follows the export code of [OpenOrienteering Mapper](https://github.com/OpenOrienteering/mapper) (GPL version 3 or later).

**The license requires that the source code of the website is available to its visitors when it is deployed with this folder.**

## Changes made in December 2026

- `export/svg/dashes.ts` is new. Dashes and symbols along lines are fitted to each line like OCAD does it, for both file formats. The rules are found by measuring how OCAD draws, since they are not published.
- The sides of double lines are moved correctly in curves and corners, are on the right side, can be dashed, and are painted in the order of their colours.
- Borders of lines from Mapper have the right distance and width, and are also drawn if the line itself is invisible.
- Corner symbols are only drawn at corner points.
- Lines in point symbols have the right ends and corners, and rings have the right size.
- Works in the browser: files are read from memory without Node.js, coordinate systems are limited to UTM and DKTM (`epsg-proj4.ts`), and `mapToSvgParts` returns the drawing in parts, so each tile only has to include what is visible on it.
