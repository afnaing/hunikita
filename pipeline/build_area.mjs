// Ringkasan per kecamatan DKI untuk langkah "Area": titik acuan, stasiun, fasilitas, gedung kandidat.
// Masukan: public/data/*.json hasil build_data.py. Keluaran: public/data/area.json
// Jalankan: node pipeline/build_area.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const D = 'public/data/';
const rd = (f) => JSON.parse(readFileSync(D + f, 'utf8'));
const kec = rd('kecamatan.geojson').features;
const st = rd('stasiun.json'), sk = rd('sekolah.json'), fk = rd('faskes.json'), ha = rd('halte.json'), ka = rd('kandidat.json');

const hav = (a, b, c, d) => { const t = (x) => (x * Math.PI) / 180, h = Math.sin(t(d - b) / 2) ** 2 + Math.cos(t(b)) * Math.cos(t(d)) * Math.sin(t(c - a) / 2) ** 2; return 2 * 6371000 * Math.asin(Math.sqrt(h)); };
const rings = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
function inRing(x, y, r) { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) o = !o; } return o; }
const inside = (g, x, y) => rings(g).some((p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h)));
const r5 = (v) => Math.round(v * 1e5) / 1e5;

const out = kec.map((f) => {
  const g = f.geometry, pts = rings(g).flatMap((p) => p[0]);
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const bb = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  // titik acuan: titik di dalam poligon yang paling dekat dengan rata-rata simpul
  const cx = xs.reduce((a, b) => a + b) / xs.length, cy = ys.reduce((a, b) => a + b) / ys.length;
  let anc = inside(g, cx, cy) ? [cx, cy] : null;
  if (!anc) { let best = 1e9; for (let i = 1; i < 40; i++) for (let j = 1; j < 40; j++) { const x = bb[0] + ((bb[2] - bb[0]) * i) / 40, y = bb[1] + ((bb[3] - bb[1]) * j) / 40; if (inside(g, x, y)) { const d = (x - cx) ** 2 + (y - cy) ** 2; if (d < best) { best = d; anc = [x, y]; } } } }
  const inn = (x, y) => x >= bb[0] && x <= bb[2] && y >= bb[1] && y <= bb[3] && inside(g, x, y);
  const sts = st.filter((s) => inn(s[2], s[3])).map((s) => [s[0], s[1], s[2], s[3]]);
  const stD = Math.round(Math.min(...st.map((s) => hav(anc[0], anc[1], s[2], s[3]))));
  const skc = [0, 0, 0, 0]; sk.forEach((s) => { if (s[2] < 4 && inn(s[0], s[1])) skc[s[2]]++; });
  const fkc = [0, 0]; fk.forEach((s) => { if (s[2] < 2 && inn(s[0], s[1])) fkc[s[2]]++; });
  const halte = ha.filter((h) => inn(h[0], h[1])).length;
  const kand = ka.filter((c) => inn(c.lon, c.lat)).map((c) => c.id);
  const kota = f.properties.kota.replace('Jakarta ', '');
  return { id: f.properties.nama.toLowerCase().replace(/[^a-z]+/g, '-'), nama: f.properties.nama, kota, anc: [r5(anc[0]), r5(anc[1])], bb: bb.map(r5), st: sts, stD, sk: skc, fk: fkc, halte, kand };
});
writeFileSync(D + 'area.json', JSON.stringify(out));
console.log('area', out.length, 'tanpa stasiun', out.filter((a) => !a.st.length).length, 'tanpa kandidat', out.filter((a) => !a.kand.length).length, 'kandidat terpetakan', out.reduce((a, b) => a + b.kand.length, 0));
