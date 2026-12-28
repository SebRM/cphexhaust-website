import {
  YFLAG_CORNER,
  type FlaggedCoord,
} from '../../panmap/coord.js'
import type { MapObject } from '../../panmap/model.js'
import type {
  LineElementsLayer,
  DoubleLineLayer,
  RenderElement,
} from '../../panmap/render-layers.js'
import { escapeXmlAttr as escapeAttr } from '../../util/xml.js'
import {
  coordsToPath,
  type Transform,
} from './path.js'
import {
  dashedPath,
  offsetPath,
  symbolPlaces,
  type LineFit,
} from './dashes.js'
import { getColor, getColorOrder, getElementColorOrder, type ColorLookup } from './colors.js'
import { ocadPointElementToSvg } from './point-symbols.js'

function lineElementsLayerToSvg(
  object: MapObject,
  layer: LineElementsLayer,
  colors: ColorLookup,
  transform: Transform,
) {
  const coords = (object.coordinates as FlaggedCoord[]) || []
  if (coords.length < 2) return null

  const rendered: Array<{ order: number; node: string }> = []
  const addElements = (
    elements: RenderElement[] | undefined,
    anchor: ArrayLike<number>,
    angle: number,
  ) => {
    if (!Array.isArray(elements)) return
    elements.forEach(element => {
      const svg = ocadPointElementToSvg(
        element,
        anchor,
        colors,
        transform,
        angle,
      )
      if (svg) {
        rendered.push({
          order: getElementColorOrder(element, colors),
          node: svg,
        })
      }
    })
  }

  if (layer.primSymElements?.length && layer.fit) {
    for (const { point, angle } of symbolPlaces(coords, layer.fit))
      addElements(layer.primSymElements, point, angle)
  }

  if (layer.cornerSymElements?.length) {
    for (let i = 1; i < coords.length - 1; i++) {
      if (!((coords[i].yFlags ?? 0) & YFLAG_CORNER)) continue
      // Halfway between the directions of the line before and after the corner.
      const [a, b, c] = [coords[i - 1], coords[i], coords[i + 1]]
      const before = Math.atan2(b[1] - a[1], b[0] - a[0])
      const after = Math.atan2(c[1] - b[1], c[0] - b[0])
      addElements(
        layer.cornerSymElements,
        b,
        Math.atan2(
          Math.sin(before) + Math.sin(after),
          Math.cos(before) + Math.cos(after),
        ),
      )
    }
  }

  if (Array.isArray(layer.startSymElements) && layer.startSymElements.length) {
    const c0 = coords[0]
    const c1 = coords[1]
    addElements(
      layer.startSymElements,
      c0,
      Math.atan2(c1[1] - c0[1], c1[0] - c0[0]),
    )
  }

  if (Array.isArray(layer.endSymElements) && layer.endSymElements.length) {
    const c0 = coords[coords.length - 2]
    const c1 = coords[coords.length - 1]
    addElements(
      layer.endSymElements,
      c1,
      Math.atan2(c1[1] - c0[1], c1[0] - c0[0]),
    )
  }

  return rendered
}

/** OCAD's double line: a filling with a line on each side, any of which may be dashed. */
function doubleLineLayerToSvg(
  object: MapObject,
  layer: DoubleLineLayer,
  colors: ColorLookup,
  transform: Transform,
) {
  const coords = (object.coordinates as FlaggedCoord[]) || []
  if (coords.length < 2 || !layer.mode) return null
  const width = layer.centerWidth || 0
  const mode = layer.mode as number
  const length = (layer.dashLength as number) || 0
  const gap = (layer.breakLength as number) || 0
  const fit: LineFit = {
    mainLength: length,
    endLength: length,
    mainGap: gap,
    secGap: 0,
    endGap: 0,
    symbols: 0,
    symbolDistance: 0,
    atLeastOne: false,
  }
  // Mode 1: continuous, 2: left side dashed, 3: both sides dashed, 4: everything dashed.
  const canDash = length > 0 && gap > 0
  const line = (
    offset: number,
    size: number | undefined,
    colorId: number | string | undefined,
    dashed: boolean,
  ) => ({
    order: getColorOrder({ ...layer, colorId } as typeof layer, colors),
    node: `<path d="${
      (offset
        ? offsetPath(coords, offset, fit, dashed && canDash, transform)
        : dashed && dashedPath(coords, fit, transform)) ||
      coordsToPath(coords, transform)
    }" stroke="${escapeAttr(
      getColor({ colorId }, colors),
    )}" stroke-width="${size}" fill="none" stroke-linejoin="miter" stroke-linecap="butt" />`,
  })
  const left = layer.leftWidth || 0
  const right = layer.rightWidth || 0
  return [
    ...((layer.flags as number) & 1 &&
    width > 0 &&
    layer.fillColorId !== undefined
      ? [line(0, width, layer.fillColorId, mode === 4)]
      : []),
    ...(left > 0
      ? [line(-(width + left) / 2, left, layer.leftColorId, mode >= 2)]
      : []),
    ...(right > 0
      ? [line((width + right) / 2, right, layer.rightColorId, mode >= 3)]
      : []),
  ]
}

export { lineElementsLayerToSvg, doubleLineLayerToSvg }
