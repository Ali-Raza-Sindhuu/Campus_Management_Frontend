import { expect, it } from 'vitest';
import { drawRoutes, placeText, readPlace } from '@/features/services/stopPlace';

it('reads two numbers or a Google Maps link', () => {
  const place = { latitude: 31.4697, longitude: 74.4087 };
  for (const text of ['31.4697, 74.4087', ' 31.4697 74.4087 ', 'https://www.google.com/maps?q=31.4697,74.4087', 'https://www.google.com/maps/@31.4697,74.4087,15z', 'https://www.google.com/maps/place/X/@31.1,74.1,17z/data=!3m1!8m2!3d31.4697!4d74.4087']) expect(readPlace(text)).toEqual(place);
  for (const text of ['', 'near the market', '31.4697', '95.1, 74.4', '100%']) expect(readPlace(text)).toBeNull();
  expect(readPlace(placeText({ latitude: '31.4697000', longitude: '74.4087000' }))).toEqual(place);
});

it('draws north up, east to the right, and leaves out stops without a place', () => {
  const map = drawRoutes([{ code: 'R-01', stops: [{ name: 'North', latitude: 31.6, longitude: 74.3 }, { name: 'East', latitude: 31.5, longitude: 74.5 }, { name: 'Unknown', latitude: null, longitude: null }] }], { latitude: 31.4, longitude: 74.3 });
  const [north, east] = map.routes[0].stops;
  expect(map.routes[0].stops).toHaveLength(2); expect(north.y).toBeLessThan(east.y); expect(east.x).toBeGreaterThan(north.x); expect(map.campus.y).toBeGreaterThan(east.y);
  expect(drawRoutes([{ code: 'R-01', stops: [{ name: 'Unknown', latitude: null, longitude: null }] }], null)).toBeNull();
});
