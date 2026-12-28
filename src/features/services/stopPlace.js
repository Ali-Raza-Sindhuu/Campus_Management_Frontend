/** Where a bus stop is (docs/13 §12.3 TP9). */
const inRange = (lat, lng) => Math.abs(lat) <= 90 && Math.abs(lng) <= 180;

/** Reads "31.4697, 74.4087" or a long Google Maps link. The pin in a link (!3d…!4d…) counts before the middle of the view (@…). */
export function readPlace(text) {
  const value = decodeURIComponent(String(text ?? '').trim().replace(/%(?![0-9a-f]{2})/gi, '%25'));
  const number = '(-?\\d{1,3}(?:\\.\\d+)?)';
  const found = value.match(new RegExp(`!3d${number}!4d${number}`)) ?? value.match(new RegExp(`[?&](?:q|query|ll|destination)=${number},\\s*${number}`)) ?? value.match(new RegExp(`@${number},${number}`)) ?? value.match(new RegExp(`^${number}\\s*[,;\\s]\\s*${number}$`));
  if (!found) return null;
  const [latitude, longitude] = [Number(found[1]), Number(found[2])];
  return inRange(latitude, longitude) ? { latitude, longitude } : null;
}
export const placeText = (stop) => (stop?.latitude === null || stop?.latitude === undefined ? '' : `${Number(stop.latitude)}, ${Number(stop.longitude)}`);
export const googleMapsUrl = ({ latitude, longitude }) => `https://www.google.com/maps/search/?api=1&query=${Number(latitude)},${Number(longitude)}`;

/** Puts all places in one drawing, north up, with the same scale in both directions. */
export function drawRoutes(routes, campus, { width = 720, height = 360, margin = 44 } = {}) {
  const has = (point) => point && point.latitude !== null && point.latitude !== undefined && point.longitude !== null && point.longitude !== undefined;
  const lines = routes.map((route) => ({ ...route, stops: route.stops.filter(has) })).filter((route) => route.stops.length);
  const points = [...lines.flatMap((route) => route.stops), ...(has(campus) ? [campus] : [])];
  if (!lines.length) return null;
  const middle = points.reduce((sum, point) => sum + Number(point.latitude), 0) / points.length; const squeeze = Math.cos((middle * Math.PI) / 180);
  const flat = (point) => [Number(point.longitude) * squeeze, -Number(point.latitude)];
  const xs = points.map((point) => flat(point)[0]); const ys = points.map((point) => flat(point)[1]);
  const [left, top] = [Math.min(...xs), Math.min(...ys)]; const [wide, tall] = [Math.max(...xs) - left, Math.max(...ys) - top];
  const scale = Math.min(wide ? (width - margin * 2) / wide : Infinity, tall ? (height - margin * 2) / tall : Infinity); const use = Number.isFinite(scale) ? scale : 1;
  const place = (point) => { const [x, y] = flat(point); return { x: (width - wide * use) / 2 + (x - left) * use, y: (height - tall * use) / 2 + (y - top) * use }; };
  return { width, height, campus: has(campus) ? place(campus) : null, routes: lines.map((route) => ({ ...route, stops: route.stops.map((stop) => ({ ...stop, ...place(stop) })) })) };
}
