import fs from 'node:fs';
import * as topojson from 'topojson-client';

const round = (n) => Math.round(n * 10) / 10;
function project(coords, bbox, W, H, pad = 4) {
  const [minLon, minLat, maxLon, maxLat] = bbox;
  const sx = (W - pad * 2) / (maxLon - minLon);
  const sy = (H - pad * 2) / (maxLat - minLat);
  const s = Math.min(sx, sy);
  const ox = pad + ((W - pad * 2) - (maxLon - minLon) * s) / 2;
  const oy = pad + ((H - pad * 2) - (maxLat - minLat) * s) / 2;
  return coords.map(([lon, lat]) => [round(ox + (lon - minLon) * s), round(oy + (maxLat - lat) * s)]);
}
function ringToPath(ring, bbox, W, H) {
  const pts = project(ring, bbox, W, H);
  const out = [];
  let last = null;
  for (const p of pts) {
    if (!last || Math.hypot(p[0] - last[0], p[1] - last[1]) > 0.9) { out.push(p); last = p; }
  }
  if (out.length < 3) return '';
  return 'M' + out.map((p) => `${p[0]},${p[1]}`).join('L') + 'Z';
}
function geomToPath(geom, bbox, W, H) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];
  return polys.map((poly) => poly.map((ring) => ringToPath(ring, bbox, W, H)).join('')).join('');
}

// ---- world
const world = JSON.parse(fs.readFileSync('node_modules/world-atlas/countries-110m.json', 'utf8'));
const fc = topojson.feature(world, world.objects.countries);
const WB = [-180, -58, 180, 84];
const W = 1000, H = 400;
const arNames = JSON.parse(fs.readFileSync('/tmp/ar_names.json', 'utf8'));
const worldOut = fc.features.map((f) => {
  const key = String(f.id).replace(/^0+/, '');
  return {
    id: String(f.id), name: f.properties?.name ?? '', ar: arNames[key] ?? f.properties?.name ?? '',
    d: geomToPath(f.geometry, WB, W, H),
  };
}).filter((c) => c.d.length > 0);
// keep small islands too but cap path length
worldOut.forEach((c) => { if (c.d.length > 9000) c.d = c.d.slice(0, 9000); });

// ---- egypt
const ne = JSON.parse(fs.readFileSync('/tmp/ne_admin1.geojson', 'utf8'));
const eg = ne.features.filter((f) => f.properties?.admin === 'Egypt');
let bb = [999, 999, -999, -999];
const walk = (c, fn) => { if (typeof c[0] === 'number') fn(c); else c.forEach((x) => walk(x, fn)); };
eg.forEach((f) => walk(f.geometry.coordinates, ([lon, lat]) => {
  bb = [Math.min(bb[0], lon), Math.min(bb[1], lat), Math.max(bb[2], lon), Math.max(bb[3], lat)];
}));
const EW = 520, EH = 560;
const egyptOut = eg.map((f) => ({
  id: String(f.properties.name).toLowerCase().replace(/[^a-z]+/g, '-').replace(/^-|-$/g, ''),
  name: f.properties.name,
  ar: f.properties.name_ar ?? '',
  d: geomToPath(f.geometry, bb, EW, EH),
})).filter((c) => c.d.length > 0);

fs.mkdirSync('src/data', { recursive: true });
fs.writeFileSync('src/data/mapPaths.json', JSON.stringify({ world: { w: W, h: H, items: worldOut }, egypt: { w: EW, h: EH, items: egyptOut } }));
console.log('world', worldOut.length, 'egypt', egyptOut.length);
console.log('egypt names:', egyptOut.map((e) => `${e.id} | ${e.name} | ${e.ar}`).join('\n'));
console.log('size', (fs.statSync('src/data/mapPaths.json').size / 1024).toFixed(0), 'KB');
