// Dashes and symbols fitted to each line the way OCAD draws them. SVG's own stroke-dasharray just repeats the pattern
// from the start and cuts it off wherever the line ends, whereas OCAD adjusts it, so every line starts and ends with a
// dash and the dashes meet at corner and dash points. OpenOrienteering Mapper does it slightly differently, but its
// symbols are translated to OCAD's fields (see fitFromMapper), so a map looks the same in both formats.

import {
  isFirstBezier,
  isFirstHolePoint,
  isSecondBezier,
  YFLAG_CORNER,
  YFLAG_DASH_POINT,
  type FlaggedCoord,
} from '../../panmap/coord.js'
import type { Transform } from './path.js'

/** OCAD's own fields. A main or end length includes the gap in the middle of it. */
export interface LineFit {
  mainLength: number
  endLength: number
  mainGap: number
  secGap: number
  endGap: number
  /** Symbols at each place, and the distance between them. */
  symbols: number
  symbolDistance: number
  /** Lines that are too short for the pattern still get one symbol. */
  atLeastOne: boolean
  /** Mapper has a single kind of marked point, so there the symbol decides what it means. */
  points?: 'corner' | 'dash'
}

/** The parts of a Mapper line symbol that decide its pattern. */
export interface MapperLine {
  dashed?: boolean
  dashLength?: number
  breakLength?: number
  dashesInGroup?: number
  inGroupBreakLength?: number
  halfOuterDashes?: boolean
  segmentLength?: number
  endLength?: number
  midSymbolsPerSpot?: number
  midSymbolDistance?: number
  showAtLeastOneSymbol?: boolean
}

/** The same translation as when Mapper saves an OCAD file (exportLineSymbolCommon and exportCoordinates). */
export function fitFromMapper(
  line: MapperLine,
  hasMidSymbol: boolean,
  hasDashSymbol: boolean,
): LineFit {
  const dash = line.dashLength || 0
  const gap = line.breakLength || 0
  const pairGap = line.inGroupBreakLength || 0
  const lengths = !line.dashed
    ? [line.segmentLength || 0, line.endLength || 0, 0, 0, 0]
    : hasMidSymbol
      ? [dash + gap, (dash + gap) / 2, 0, gap, 0]
      : (line.dashesInGroup || 1) > 1
        ? [2 * dash + pairGap, 2 * dash + pairGap, gap, pairGap, pairGap]
        : [dash, line.halfOuterDashes ? dash / 2 : dash, gap, 0, 0]
  const [mainLength, endLength, mainGap, secGap, endGap] = lengths
  return {
    mainLength,
    endLength,
    mainGap,
    secGap,
    endGap,
    symbols: line.midSymbolsPerSpot ?? 1,
    symbolDistance: line.midSymbolDistance || 0,
    atLeastOne: line.showAtLeastOneSymbol !== false,
    points: line.dashed && !hasDashSymbol ? 'dash' : 'corner',
  }
}

export type Interval = [start: number, end: number]
export interface Mark {
  at: number
  kind: 'corner' | 'dash'
}

/**
 * Where a line is drawn and where its symbols are, as distances along it.
 *
 * Every section between corner and dash points is fitted by itself. It has an end length in each end (half a main length
 * at a dash point) with main lengths between them. Their number is the closest fit, the gaps keep their size and the
 * rest is scaled. Symbols are placed where the lengths meet, which is in the middle of the main gaps. Found by measuring
 * lines drawn by OCAD, as the rule is not published.
 */
export function fitLine(
  length: number,
  marks: Mark[],
  d: LineFit,
): { dashes: Interval[]; symbols: number[] } {
  const out: Interval[] = []
  const symbols: number[] = []
  const inner = marks.filter(m => m.at > 0 && m.at < length)
  const stops = [0, ...inner.map(m => m.at), length]
  const dashed = d.mainLength > 0 && (d.mainGap > 0 || d.secGap > 0)
  // A gap that is longer than the dash it is in cannot be drawn.
  const sec = d.secGap < d.mainLength ? d.secGap : 0
  const end = d.endLength || (dashed ? d.mainLength : 0)
  const endGap = d.endLength ? d.endGap : d.secGap
  const addSymbols = (at: number) => {
    for (let i = 0; i < d.symbols; i++)
      symbols.push(at + (i - (d.symbols - 1) / 2) * d.symbolDistance)
  }

  for (let i = 1; i < stops.length; i++) {
    const start = stops[i - 1]
    const size = stops[i] - start
    const place = (units: number[][], canShrink: boolean): boolean => {
      const gaps = (units.length - 1) * d.mainGap
      const wanted = units.reduce((sum, u) => sum + u[0], 0)
      const fixed = units.reduce((sum, u) => sum + u[1], 0)
      if (size - gaps <= fixed || wanted <= fixed) return false
      if (!canShrink && size - gaps < wanted / 2) return false
      const scale = (size - gaps - fixed) / (wanted - fixed)
      let at = start
      units.forEach(([unit, gap], n) => {
        const ink = (unit - gap) * scale
        if (gap)
          out.push([at, at + ink / 2], [at + ink / 2 + gap, at + ink + gap])
        else out.push([at, at + ink])
        at += ink + gap + d.mainGap
        if (n < units.length - 1) addSymbols(at - d.mainGap / 2)
      })
      return true
    }
    if (d.mainLength > 0) {
      const ends = [inner[i - 2], inner[i - 1]].map(m =>
        m?.kind === 'dash'
          ? [d.mainLength / 2, endGap < d.mainLength / 2 ? endGap : 0]
          : [end, endGap < end ? endGap : 0],
      )
      const between = Math.round(
        (size - d.mainGap - ends[0][0] - ends[1][0]) /
          (d.mainLength + d.mainGap),
      )
      const units = [
        ends[0],
        ...Array(Math.max(0, between)).fill([d.mainLength, sec]),
        ends[1],
      ]
      if (place(units, between >= 0)) continue
      // A short line has no room for pairs, but may have for single dashes.
      if (
        d.mainGap &&
        sec &&
        size >= (ends[0][0] + ends[1][0]) / 2 &&
        place(
          ends.map(([unit]) => [unit, 0]),
          true,
        )
      )
        continue
    }
    out.push([start, stops[i]])
    if (d.atLeastOne) addSymbols(start + size / 2)
  }

  // Dashes that touch are one dash, so there is no seam between them.
  const dashes: Interval[] = []
  for (const [a, b] of out) {
    const last = dashes[dashes.length - 1]
    if (last && a <= last[1] + 1e-6) last[1] = Math.max(last[1], b)
    else if (b > a) dashes.push([a, b])
  }
  return { dashes, symbols: symbols.filter(at => at >= 0 && at <= length) }
}

type Point = [number, number]
interface Segment {
  points: Point[] // 2 for a straight line, 4 for a curve
  start: number
  end: number
  table?: number[] // distance along a curve at evenly spaced values of t
}
const STEPS = 32

const mix = (a: Point, b: Point, t: number): Point => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
]

/** The two halves of a curve, divided at t. */
function splitCurve([a, b, c, d]: Point[], t: number): [Point[], Point[]] {
  const ab = mix(a, b, t)
  const bc = mix(b, c, t)
  const cd = mix(c, d, t)
  const abc = mix(ab, bc, t)
  const bcd = mix(bc, cd, t)
  const mid = mix(abc, bcd, t)
  return [
    [a, ab, abc, mid],
    [mid, bcd, cd, d],
  ]
}

function toSegment(points: Point[], start: number): Segment {
  if (points.length === 2) {
    const [a, b] = points
    return { points, start, end: start + Math.hypot(b[0] - a[0], b[1] - a[1]) }
  }
  const table = [0]
  let previous = points[0]
  for (let i = 1; i <= STEPS; i++) {
    const next = splitCurve(points, i / STEPS)[1][0]
    table.push(
      table[i - 1] + Math.hypot(next[0] - previous[0], next[1] - previous[1]),
    )
    previous = next
  }
  return { points, start, end: start + table[STEPS], table }
}

/** The part of a segment between two distances along the line. */
function cut(segment: Segment, from: number, to: number): Point[] {
  const { points, start, end, table } = segment
  const position = (distance: number): number => {
    if (distance <= start) return 0
    if (distance >= end) return 1
    if (!table) return (distance - start) / (end - start)
    let i = 1
    while (i < STEPS && table[i] < distance - start) i++
    const step = table[i] - table[i - 1] || 1
    return (i - 1 + (distance - start - table[i - 1]) / step) / STEPS
  }
  const t0 = position(from)
  const t1 = position(to)
  if (points.length === 2)
    return [mix(points[0], points[1], t0), mix(points[0], points[1], t1)]
  const rest = t0 > 0 ? splitCurve(points, t0)[1] : points
  return t1 < 1 ? splitCurve(rest, (t1 - t0) / (1 - t0))[0] : rest
}

interface Trace {
  segments: Segment[]
  marks: Mark[]
  length: number
}

/** The separate parts of a line, measured. */
function traceLine(
  coordinates: FlaggedCoord[],
  fit: LineFit,
  isArea: boolean,
): Trace[] {
  const traces: Trace[] = []
  const tracePart = (coords: FlaggedCoord[]) => {
    if (coords.length < 2) return
    const point = (c: FlaggedCoord): Point => [c[0], c[1]]
    const segments: Segment[] = []
    const marks: Mark[] = []
    let current = point(coords[0])
    let controls: Point[] = []
    let length = 0
    const add = (to: Point) => {
      const segment = toSegment(
        controls.length === 2 ? [current, ...controls, to] : [current, to],
        length,
      )
      if (segment.end > segment.start) segments.push(segment)
      length = segment.end
      current = to
      controls = []
    }
    for (const c of coords.slice(1)) {
      if (isFirstBezier(c) || isSecondBezier(c)) {
        controls.push(point(c))
        continue
      }
      add(point(c))
      const flags = (c.yFlags ?? 0) & (YFLAG_DASH_POINT | YFLAG_CORNER)
      if (flags)
        marks.push({
          at: length,
          kind: fit.points ?? (flags & YFLAG_DASH_POINT ? 'dash' : 'corner'),
        })
    }
    const first = point(coords[0])
    if (isArea && (first[0] !== current[0] || first[1] !== current[1]))
      add(first)
    if (segments.length) traces.push({ segments, marks, length })
  }

  // The hole flag is on the last coordinate of a part (see coordsToPath).
  let part: FlaggedCoord[] = []
  for (const c of coordinates) {
    part.push(c)
    if (part.length > 1 && isFirstHolePoint(c)) {
      tracePart(part)
      part = []
    }
  }
  tracePart(part)
  return traces
}

/** An SVG path with one sub-path for each dash, or null if the line is not dashed. */
export function dashedPath(
  coordinates: FlaggedCoord[],
  fit: LineFit | null | undefined,
  transform: Transform = c => c,
  isArea = false,
): string | null {
  if (!fit || !(fit.mainLength > 0) || !(fit.mainGap > 0 || fit.secGap > 0))
    return null
  const commands: string[] = []
  const at = (p: Point) => {
    const q = transform(p)
    return `${+q[0].toFixed(2)} ${+q[1].toFixed(2)}`
  }
  for (const { segments, marks, length } of traceLine(coordinates, fit, isArea)) {
    let i = 0
    for (const [from, to] of fitLine(length, marks, fit).dashes) {
      while (i < segments.length - 1 && segments[i].end <= from) i++
      for (let j = i; j < segments.length && segments[j].start < to; j++) {
        const p = cut(segments[j], from, to)
        if (j === i) commands.push(`M ${at(p[0])}`)
        commands.push(
          p.length === 2
            ? `L ${at(p[1])}`
            : `C ${at(p[1])} ${at(p[2])} ${at(p[3])}`,
        )
      }
    }
  }
  return commands.join(' ')
}

/** The places of the symbols along a line, with the direction of the line there. */
export function symbolPlaces(
  coordinates: FlaggedCoord[],
  fit: LineFit,
): { point: Point; angle: number }[] {
  return traceLine(coordinates, fit, false).flatMap(
    ({ segments, marks, length }) =>
      fitLine(length, marks, fit).symbols.map(distance => {
        const segment =
          segments.find(s => s.end >= distance) ?? segments[segments.length - 1]
        const step = (segment.end - segment.start) / 100
        const point = cut(segment, distance, segment.end)[0]
        const before = cut(segment, distance - step, segment.end)[0]
        const after = cut(segment, distance + step, segment.end)[0]
        return {
          point,
          angle: Math.atan2(after[1] - before[1], after[0] - before[0]),
        }
      }),
  )
}

/**
 * A line moved to one side, for example the edge of a road: one sub-path for each dash, or a single one if there is no
 * dash pattern. Positive is to the right in the direction of the line.
 */
export function offsetPath(
  coordinates: FlaggedCoord[],
  offset: number,
  fit: LineFit,
  dashed: boolean,
  transform: Transform = c => c,
  isArea = false,
): string {
  const commands: string[] = []
  for (const { segments, marks, length } of traceLine(coordinates, fit, isArea)) {
    const parts: Interval[] = dashed
      ? fitLine(length, marks, fit).dashes
      : [[0, length]]
    const first = segments[0].points[0]
    const last = segments[segments.length - 1].points.at(-1)!
    const isRing = first[0] === last[0] && first[1] === last[1]
    for (const [from, to] of parts) {
      const points: Point[] = []
      for (const segment of segments) {
        if (segment.end <= from || segment.start >= to) continue
        const p = cut(segment, from, to)
        if (!points.length) points.push(p[0])
        if (p.length === 2) points.push(p[1])
        else
          for (let i = 1; i <= 12; i++)
            points.push(i < 12 ? splitCurve(p, i / 12)[1][0] : p[3])
      }
      const closed = isRing && from <= 0 && to >= length
      moveSideways(points, offset, closed).forEach((p, i) => {
        const q = transform(p)
        commands.push(
          `${i ? 'L' : 'M'} ${+q[0].toFixed(2)} ${+q[1].toFixed(2)}`,
        )
      })
      if (closed) commands.push('Z')
    }
  }
  return commands.join(' ')
}

function moveSideways(line: Point[], offset: number, closed: boolean): Point[] {
  const points = line.filter(
    (p, i) => !i || p[0] !== line[i - 1][0] || p[1] !== line[i - 1][1],
  )
  if (closed) points.pop()
  if (points.length < 2) return []
  const count = points.length
  // The direction to the right of each piece (y points down).
  const normal = (i: number): Point => {
    const [a, b] = [points[(i + count) % count], points[(i + 1) % count]]
    const size = Math.hypot(b[0] - a[0], b[1] - a[1])
    return [-(b[1] - a[1]) / size, (b[0] - a[0]) / size]
  }
  return points.flatMap(([x, y], i): Point[] => {
    const n1 = normal(!closed && i === 0 ? 0 : i - 1)
    const n2 = normal(!closed && i === count - 1 ? count - 2 : i)
    // Where the two moved pieces meet, unless the corner is so sharp that it would be far away.
    const cos = 1 + n1[0] * n2[0] + n1[1] * n2[1]
    if (cos > 0.15)
      return [
        [
          x + ((n1[0] + n2[0]) / cos) * offset,
          y + ((n1[1] + n2[1]) / cos) * offset,
        ],
      ]
    return [n1, n2].map(n => [x + n[0] * offset, y + n[1] * offset])
  })
}
