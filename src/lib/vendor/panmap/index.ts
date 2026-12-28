// The parts of panmap that the website uses. See README.md.
import readOcad from './formats/ocad/reader/index.js'
import readOmap from './formats/omap/reader/index.js'
import type Panmap from './panmap/model.js'

/** Reads the content of an .ocd, .omap or .xmap file. Throws if it is not one of these, or if it is too old. */
export function readMap(data: Uint8Array): Panmap {
  const start = new TextDecoder().decode(data.subarray(0, 256)).trimStart()
  return start.startsWith('<')
    ? readOmap(new TextDecoder().decode(data))
    : readOcad(data, { quietWarnings: true })
}

export { mapToSvgParts, type SvgParts } from './export/svg/index.js'
export { proj4ForEpsg } from './formats/ocad/reader/decode/epsg-proj4.js'
export type { MapCrs, MapObject, MapSymbol } from './panmap/model.js'
export type { Panmap }
