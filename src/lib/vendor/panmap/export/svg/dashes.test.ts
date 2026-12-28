import { describe, expect, test } from 'vitest'
import { fitFromMapper, fitLine, type LineFit } from './dashes'

// The lengths of dashes were measured on lines drawn by OCAD. They are in 0.01 mm.
const fit = (fields: Partial<LineFit>): LineFit => ({
  mainLength: 0,
  endLength: 0,
  mainGap: 0,
  secGap: 0,
  endGap: 0,
  symbols: 1,
  symbolDistance: 0,
  atLeastOne: false,
  ...fields,
})
const indistinctPath = fit({ mainLength: 338, endLength: 338, mainGap: 120, secGap: 38, endGap: 38 })
const vehicleTrack = fit({ mainLength: 300, endLength: 300, mainGap: 38 })
const smallPath = fit({ mainLength: 150, endLength: 150, mainGap: 38 })

const dashes = (length: number, line: LineFit) =>
  fitLine(length, [], line).dashes.map(dash => dash.map(Math.round))

describe('fitLine draws the same dashes as OCAD', () => {
  test('dashes in pairs are stretched to fill the line, but the gaps are not', () => {
    const result = dashes(1321, indistinctPath)
    const measured = [[0, 160], [196, 358], [480, 642], [676, 844], [962, 1124], [1162, 1321]]
    expect(result).toHaveLength(measured.length)
    result.flat().forEach((value, i) => {
      expect(Math.abs(value - measured.flat()[i])).toBeLessThanOrEqual(6)
    })
  })

  test('a line that is too short for two pairs has two single dashes', () => {
    const [first, second, ...rest] = dashes(441, indistinctPath)
    expect(rest).toEqual([])
    expect(second[0] - first[1]).toBeGreaterThanOrEqual(119)
    expect(second[0] - first[1]).toBeLessThanOrEqual(121)
  })

  test('a line is only divided when there is room for it', () => {
    expect(dashes(320, vehicleTrack)).toEqual([[0, 320]])
    expect(dashes(343, vehicleTrack)).toHaveLength(2)
    expect(dashes(200, smallPath)).toHaveLength(2)
  })

  test('a line always starts and ends with a dash', () => {
    for (let length = 1; length < 3000; length += 7) {
      for (const line of [indistinctPath, vehicleTrack, smallPath]) {
        const result = fitLine(length, [], line).dashes
        expect(result[0][0]).toBe(0)
        expect(result.at(-1)![1]).toBeCloseTo(length, 6)
      }
    }
  })

  test('dashes meet at corner points and dash points', () => {
    for (const kind of ['corner', 'dash'] as const) {
      const result = fitLine(1000, [{ at: 430, kind }], smallPath).dashes
      expect(result.some(([from, to]) => from < 430 && to > 430)).toBe(true)
    }
  })

  test('symbols are placed in the middle of the gaps', () => {
    const { dashes, symbols } = fitLine(1000, [], smallPath)
    const middles = dashes.slice(1).map(([start], i) => (start + dashes[i][1]) / 2)
    expect(symbols).toHaveLength(middles.length)
    symbols.forEach((at, i) => expect(at).toBeCloseTo(middles[i], 6))
  })
})

test('symbols from Mapper are drawn like the same symbols in OCAD', () => {
  const pairs = { dashed: true, dashLength: 150, breakLength: 120, dashesInGroup: 2, inGroupBreakLength: 38 }
  expect(fitFromMapper(pairs, false, false)).toMatchObject({
    mainLength: 338,
    endLength: 338,
    mainGap: 120,
    secGap: 38,
    endGap: 38,
  })
  const single = { dashed: true, dashLength: 300, breakLength: 38, dashesInGroup: 1 }
  expect(fitFromMapper(single, false, false)).toMatchObject({
    mainLength: 300,
    endLength: 300,
    mainGap: 38,
    secGap: 0,
  })
})
