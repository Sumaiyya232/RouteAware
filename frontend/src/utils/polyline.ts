/**
 * Decodes a Google/OpenRouteService encoded polyline string into
 * Leaflet-compatible [latitude, longitude] coordinate pairs.
 */
export function decodePolyline(encoded: string, precision = 5): [number, number][] {
  if (!encoded) return [];

  // Strip surrounding JSON quotes if stored as a JSON-encoded string
  let cleaned = encoded.trim();
  if (cleaned.startsWith('"') && cleaned.endsWith('"')) {
    try {
      cleaned = JSON.parse(cleaned) as string;
    } catch {
      cleaned = cleaned.slice(1, -1);
    }
  }

  const coords: [number, number][] = [];
  const factor = Math.pow(10, precision);
  let index = 0;
  let lat = 0;
  let lng = 0;

  while (index < cleaned.length) {
    let shift = 0;
    let result = 0;
    let byte = 0;
    do {
      byte = cleaned.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < cleaned.length);
    const deltaLat = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lat += deltaLat;

    shift = 0;
    result = 0;
    do {
      byte = cleaned.charCodeAt(index++) - 63;
      result |= (byte & 0x1f) << shift;
      shift += 5;
    } while (byte >= 0x20 && index < cleaned.length);
    const deltaLng = (result & 1) !== 0 ? ~(result >> 1) : result >> 1;
    lng += deltaLng;

    coords.push([lat / factor, lng / factor]);
  }

  return coords;
}
