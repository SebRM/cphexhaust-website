/**
 * PROJ.4 string for an EPSG code, or undefined if unknown. Covers UTM (WGS 84 and ETRS89) and the Danish DKTM zones, so
 * no table of all coordinate systems is needed in the browser.
 */
export function proj4ForEpsg(
  epsg: string | number | undefined,
): string | undefined {
  const code = Number(epsg)
  const zone = code % 100
  if (zone >= 1 && zone <= 60) {
    if (code >= 32601 && code <= 32660)
      return `+proj=utm +zone=${zone} +datum=WGS84 +units=m +no_defs`
    if (code >= 32701 && code <= 32760)
      return `+proj=utm +zone=${zone} +south +datum=WGS84 +units=m +no_defs`
  }
  if (code >= 25828 && code <= 25838)
    return `+proj=utm +zone=${zone} +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs`

  // DKTM1-4: central meridian and false easting
  const dktm = { 4093: [9, 200000], 4094: [10, 400000], 4095: [11.75, 600000], 4096: [15, 800000] }[code]
  if (dktm)
    return `+proj=tmerc +lat_0=0 +lon_0=${dktm[0]} +k=0.99998 +x_0=${dktm[1]} +y_0=-5000000 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs`
}
