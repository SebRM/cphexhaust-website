/**
 * Cross-format representation codecs shared by more than one format.
 * (Format-specific codecs live in that format's own codecs/ dir.)
 *
 *   extensions   — canonical `extensions` map ↔ the gitmap-extensions fence
 *                  embedded in OCAD/OMap notes text.
 *   pattern-fill — the point-pattern fill's dominant-ink rule.
 */
export * from './extensions.js'
export * from './pattern-fill.js'
