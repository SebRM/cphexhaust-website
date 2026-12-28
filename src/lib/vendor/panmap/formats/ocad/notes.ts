import type OcadFile from './native/ocad-file.js'
import type { ParameterStringValues } from './reader/decode/parameter-string.js'
import { formatNotes } from '../codecs/index.js'

/**
 * OCAD parameter string record type used to store the map notes / file
 * information text. Verified for OCAD 11+; older versions may need a
 * different value. If your fixtures store notes elsewhere, override this
 * constant or extend syncNotesIntoOcadFile to search additional recTypes.
 */
export const OCAD_NOTES_RECTYPE = 1061

interface RawParameterString {
  recType: number
  values: ParameterStringValues
  _byteRange?: { start: number; end: number }
  _indexRecord?: { pos: number; len: number; recType: number; objIndex: number }
}

/**
 * Update (or create) the map-notes parameter string on an OcadFile so that
 * a subsequent encode picks up any changes to `map.notes` / `map.extensions`.
 */
export function syncNotesIntoOcadFile(
  ocadFile: OcadFile,
  userText: string,
  extensions: Record<string, unknown>,
): void {
  // The model holds notes with `\n` line endings; OCAD stores CRLF.
  const nextText = toCrlf(formatNotes(userText, extensions))
  const existing = findNotesEntry(ocadFile)

  if (existing) {
    const currentText = String(existing.values._first ?? '')
    if (currentText === nextText) return
    // Replace the whole value in place (other references share this object):
    // drop any sub-fields left over from a TAB-split read so they aren't
    // re-appended after the new text on encode.
    for (const key of Object.keys(existing.values)) {
      if (key !== '_first' && key !== '_pairs') delete existing.values[key]
    }
    existing.values._first = nextText
    existing.values._pairs = []
    delete existing._byteRange // force re-encode from values
    return
  }

  if (nextText === '') return

  const created: RawParameterString = {
    recType: OCAD_NOTES_RECTYPE,
    values: { _first: nextText, _pairs: [] },
  }
  ocadFile.rawParameterStrings.push(created)
  const grouped = ocadFile.parameterStrings[OCAD_NOTES_RECTYPE]
  if (grouped) grouped.push(created.values)
  else ocadFile.parameterStrings[OCAD_NOTES_RECTYPE] = [created.values]
}

/** Normalise any line endings to `\n` (the model's canonical form). */
export function toLf(text: string): string {
  return text.replace(/\r\n?/g, '\n')
}

function toCrlf(text: string): string {
  return toLf(text).replace(/\n/g, '\r\n')
}

function findNotesEntry(ocadFile: OcadFile): RawParameterString | null {
  for (const raw of ocadFile.rawParameterStrings as RawParameterString[]) {
    if (raw && raw.recType === OCAD_NOTES_RECTYPE) return raw
  }
  return null
}
