/** OMap reader: the text of an .omap or .xmap file → Panmap. */
import { parseOmapXml } from './decode.js'
import toPanmap from './to-panmap.js'
import type Panmap from '../../../panmap/model.js'

export default function read(xml: string): Panmap {
  return toPanmap(parseOmapXml(xml))
}
