import type Panmap from '../../panmap/model.js'
import type { MapObject } from '../../panmap/model.js'
import type { RenderLayer } from '../../panmap/render-layers.js'
import {
  getColorsById,
  getSymbolsById,
  getColorOrder,
  type ColorLookup,
} from './colors.js'
import { objectLayerToSvg } from './dispatch.js'

export interface SvgParts {
  /** Patterns that the nodes can refer to. */
  defs: string[]
  /** SVG elements in the order they are painted. */
  nodes: string[]
}

/** Draws the objects of a map that are not left out. The coordinates are map units (0.01 mm) with y pointing down. */
export function mapToSvgParts(
  map: Panmap,
  isIncluded: (object: MapObject) => boolean = () => true,
): SvgParts {
  const symbols = getSymbolsById(map)
  const colors = getColorsById(map)
  const nodes: Array<{ sequence: number; order: number; node: string }> = []
  const defs: string[] = []
  let patternId = 0
  let sequence = 0

  map.objects.forEach(object => {
    // Objects without a symbol have nothing to draw them with.
    const symbol = symbols[object.symbolId]
    if (!symbol || symbol.hidden || object.hidden || !isIncluded(object)) return
    symbol.layers.forEach(layer => {
      const rendered = objectLayerToSvg(
        object,
        layer,
        colors,
        defs,
        patternId++,
        coord => coord,
        symbols,
      )
      renderedLayerEntries(rendered, layer, colors).forEach(entry => {
        nodes.push({ ...entry, sequence: sequence++ })
      })
    })
  })

  nodes.sort((a, b) => b.order - a.order || a.sequence - b.sequence)
  return { defs, nodes: nodes.map(({ node }) => node) }
}

function renderedLayerEntries(
  rendered: string | null | Array<{ order?: number; node: string }>,
  layer: RenderLayer,
  colors: ColorLookup,
): Array<{ order: number; node: string }> {
  if (!rendered) return []
  if (Array.isArray(rendered)) {
    return rendered
      .filter(entry => entry && entry.node)
      .map(entry => ({
        order:
          entry.order !== undefined
            ? entry.order
            : getColorOrder(layer, colors),
        node: entry.node,
      }))
  }
  return [
    {
      order: getColorOrder(layer, colors),
      node: rendered,
    },
  ]
}
