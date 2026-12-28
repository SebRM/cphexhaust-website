/**
 * The dominant ink of a point-pattern (structure) area fill, as reported on
 * the `point-pattern-fill` layer's `colorId`: the colour of the stamp's FIRST
 * element.
 *
 * Both readers must use the same rule or the same symbol diverges across
 * formats. Element order is identical in OCAD and xmap, but palette numbering
 * isn't (OCAD colour numbers vs Mapper priorities), so a "lowest colour slot"
 * rule picks different inks — e.g. 113 Broken ground, whose stamp mixes
 * "Brown 100% line symbols" and "Brown 100% point symbols".
 */
export function patternFillColor<C>(
  elements: readonly { color?: C }[],
  fallback: C,
): C {
  return elements.length > 0 ? (elements[0].color ?? fallback) : fallback
}
