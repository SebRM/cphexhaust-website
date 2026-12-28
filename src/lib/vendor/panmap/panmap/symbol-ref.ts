/**
 * An object symbol reference with no symbol in the map.
 *
 * Mapper's built-in "undefined" symbols (an object whose symbol was deleted,
 * or imported without one) are referenced by negative indices with no
 * symbol-table entry, and Mapper's OCD export writes such objects with
 * symbol 0. The model has no explicit undefined symbol, so the raw integer
 * reference is carried through every format (a gitmap stores it as a
 * string). Returns that integer, or `undefined` when `symbolId` is not an
 * integer reference — a dangling reference of any other shape is an error
 * for the caller to raise.
 */
export function undefinedSymbolIndex(symbolId: unknown): number | undefined {
  if (typeof symbolId === 'number') {
    return Number.isInteger(symbolId) ? symbolId : undefined
  }
  if (typeof symbolId === 'string' && /^-?\d+$/.test(symbolId)) {
    return Number(symbolId)
  }
  return undefined
}

/** The error for an object symbol reference that resolves to nothing. */
export function unknownSymbolError(
  objectLabel: string,
  symbolId: unknown,
): Error {
  return new Error(
    `${objectLabel} references unknown symbol ${JSON.stringify(symbolId)}`,
  )
}
