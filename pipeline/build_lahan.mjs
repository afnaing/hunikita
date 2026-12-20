// Kandidat LAHAN KOSONG: OSM landuse=greenfield (Overpass) + kurasi manual bersumber (pipeline/lahan_kurasi.json).
// Masukan : pipeline/in/greenfield_overpass.json, pipeline/in/greenfield_bangunan_overpass.json (unduh ulang dengan --unduh),
//           public/data/{kecamatan.geojson,stasiun,sekolah,faskes,halte,kandidat}.json
// Keluaran: kandidat.json (+ entri jenis "lahan"), public/data/lahan.geojson (poligon), pipeline/out/lahan_untuk_sheet.csv
// Urutan  : build_data.py → node pipeline/build_lahan.mjs [--unduh] → node pipeline/build_area.mjs
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const D = 'public/data/', IN = 'pipeline/in/';
const BB = '-6.38,106.68,-6.08,106.98'; // kotak DKI (daratan)
const MIN_LUAS = 3000;      // m², cukup untuk satu tower rusun
const MAX_TERBANGUN = 0.25; // poligon yang ≥25% tertutup bangunan OSM dianggap sudah terpakai
const KLB = 3.5, EF = 0.7, LUAS_UNIT = 36; // sama dengan nilai awal di lib/asumsi.js (dihitung ulang di aplikasi)

async function overpass(q, file) {
  for (let i = 0; i < 6; i++) {
    const r = await fetch('https://overpass-api.de/api/interpreter', { method: 'POST', headers: { 'User-Agent': 'hunikita-prototype' }, body: new URLSearchParams({ data: q }) });
    const t = await r.text();
    if (t.trimStart().startsWith('{')) { writeFileSync(IN + file, t); return; }
    console.log('Overpass sibuk, coba lagi…'); await new Promise((s) => setTimeout(s, 15000 * (i + 1)));
  }
  throw new Error('Overpass gagal');
}
if (process.argv.includes('--unduh')) {
  mkdirSync(IN, { recursive: true });
  await overpass(`[out:json][timeout:120];(way["landuse"="greenfield"](${BB});relation["landuse"="greenfield"](${BB}););out geom tags;`, 'greenfield_overpass.json');
  await overpass(`[out:json][timeout:180];way["landuse"="greenfield"](${BB});map_to_area->.ga;(way["building"](area.ga););out geom;`, 'greenfield_bangunan_overpass.json');
}

const rd = (f) => JSON.parse(readFileSync(f, 'utf8'));
const kec = rd(D + 'kecamatan.geojson').features, st = rd(D + 'stasiun.json'), sk = rd(D + 'sekolah.json'), fk = rd(D + 'faskes.json'), ha = rd(D + 'halte.json');
const gf = rd(IN + 'greenfield_overpass.json').elements, bld = rd(IN + 'greenfield_bangunan_overpass.json').elements;
const kurasi = rd('pipeline/lahan_kurasi.json');

const r5 = (v) => Math.round(v * 1e5) / 1e5;
const hav = (a, b, c, d) => { const t = (x) => (x * Math.PI) / 180, h = Math.sin(t(d - b) / 2) ** 2 + Math.cos(t(b)) * Math.cos(t(d)) * Math.sin(t(c - a) / 2) ** 2; return 2 * 6371000 * Math.asin(Math.sqrt(h)); };
function inRing(x, y, r) { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) o = !o; } return o; }
const rings = (g) => (g.type === 'Polygon' ? [g.coordinates] : g.coordinates);
const inGeom = (g, x, y) => rings(g).some((p) => inRing(x, y, p[0]) && !p.slice(1).some((h) => inRing(x, y, h)));
function luas(r) { // m², proyeksi ekuirektangular lokal
  const k = 111320, kx = k * Math.cos((r[0][1] * Math.PI) / 180); let s = 0;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] * kx) * (r[i][1] * k) - (r[i][0] * kx) * (r[j][1] * k);
  return Math.abs(s / 2);
}
const mean = (r) => [r.reduce((a, p) => a + p[0], 0) / r.length, r.reduce((a, p) => a + p[1], 0) / r.length];
function titikDalam(r) { // titik di dalam poligon terdekat ke rata-rata simpul
  const c = mean(r); if (inRing(c[0], c[1], r)) return c;
  const xs = r.map((p) => p[0]), ys = r.map((p) => p[1]), b = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  let best = null, bd = 1e9;
  for (let i = 1; i < 30; i++) for (let j = 1; j < 30; j++) { const x = b[0] + ((b[2] - b[0]) * i) / 30, y = b[1] + ((b[3] - b[1]) * j) / 30; if (inRing(x, y, r)) { const d = (x - c[0]) ** 2 + (y - c[1]) ** 2; if (d < bd) { bd = d; best = [x, y]; } } }
  return best || c;
}
const kecOf = (x, y) => kec.find((f) => inGeom(f.geometry, x, y))?.properties;

// fasilitas sekitar: format sama dengan kandidat gedung (build_data.py)
function sekitar(lon, lat) {
  const ds = st.map((s) => [s, hav(lon, lat, s[2], s[3])]).sort((a, b) => a[1] - b[1]).slice(0, 2);
  const dsk = sk.map((s) => [s, hav(lon, lat, s[0], s[1])]), dfk = fk.map((s) => [s, hav(lon, lat, s[0], s[1])]);
  const near = (arr, j) => { const m = arr.filter(([s]) => s[2] === j).sort((a, b) => a[1] - b[1])[0]; return m ? [m[0][3], Math.round(m[1])] : null; };
  return {
    st: ds.map(([s, d]) => [s[0], s[1], Math.round(d)]),
    halte500: ha.filter((h) => hav(lon, lat, h[0], h[1]) <= 500).length,
    sk: [0, 1, 2, 3].map((j) => dsk.filter(([s, d]) => s[2] === j && d <= 1000).length),
    skN: [0, 1, 2, 3].map((j) => near(dsk, j)),
    fk: [0, 1, 2].map((j) => dfk.filter(([s, d]) => s[2] === j && d <= 2000).length),
    fkN: [0, 1].map((j) => near(dfk, j)),
  };
}

// --- OSM greenfield ---
const BAD = /waduk|situ|danau|taman|hutan|makam|kuburan|lapangan|rth/i;
const bldR = bld.filter((b) => b.geometry?.length > 3).map((b) => { const r = b.geometry.map((p) => [p.lon, p.lat]); return { c: mean(r), a: luas(r) }; });
const ring = (e) => {
  if (e.type === 'way') return e.geometry?.map((p) => [p.lon, p.lat]);
  const outs = (e.members || []).filter((m) => m.role === 'outer' && m.geometry?.length > 3).map((m) => m.geometry.map((p) => [p.lon, p.lat]));
  return outs.sort((a, b) => luas(b) - luas(a))[0];
};
const alasan = {}, tolak = (k) => { alasan[k] = (alasan[k] || 0) + 1; };
const osm = [];
for (const e of gf) {
  const r = ring(e), t = e.tags || {};
  if (!r || r.length < 4) { tolak('geometri'); continue; }
  if (t.natural || t.leisure || t.amenity || BAD.test(t.name || '')) { tolak('tag/nama bukan lahan kosong'); continue; }
  const L = luas(r); if (L < MIN_LUAS) { tolak('< ' + MIN_LUAS + ' m²'); continue; }
  const [lon, lat] = titikDalam(r), k = kecOf(lon, lat);
  if (!k) { tolak('di luar DKI'); continue; }
  const terbangun = bldR.filter((b) => inRing(b.c[0], b.c[1], r)).reduce((s, b) => s + b.a, 0) / L;
  if (terbangun >= MAX_TERBANGUN) { tolak('sudah terbangun ≥25%'); continue; }
  osm.push({ e, r, L, lon, lat, k, terbangun });
}
osm.sort((a, b) => b.L - a.L);
const nomor = {};
const out = osm.map(({ e, r, L, lon, lat, k, terbangun }) => {
  const n = (nomor[k.nama] = (nomor[k.nama] || 0) + 1);
  return {
    id: (e.type === 'way' ? 'lw' : 'lr') + e.id, jenis: 'lahan', nama: e.tags?.name || `Lahan kosong ${k.nama} ${n}`, kep: 'belum diketahui',
    kota: k.kota.replace('Jakarta ', ''), kec: k.nama, kel: '', lantai: null, kompleks: false, tapak: Math.round(L), luas: Math.round(L),
    unit: Math.round((L * KLB * EF) / LUAS_UNIT / 10) * 10, unitTetap: false, terbangun: Math.round(terbangun * 100),
    lon: r5(lon), lat: r5(lat), ...sekitar(lon, lat), sumber: [['OpenStreetMap landuse=greenfield', `https://www.openstreetmap.org/${e.type}/${e.id}`]], perkiraan: false, tampil: true,
    _ring: r,
  };
});
// --- kurasi manual ---
for (const c of kurasi) {
  const k = kecOf(c.lon, c.lat);
  out.push({
    id: c.id, jenis: 'lahan', nama: c.nama, kep: c.kep, kota: k ? k.kota.replace('Jakarta ', '') : '', kec: k?.nama || '', kel: '', lantai: null, kompleks: false,
    tapak: c.luas, luas: c.luas, unit: c.unit ?? Math.round((c.luas * KLB * EF) / LUAS_UNIT / 10) * 10, unitTetap: c.unit != null, terbangun: null,
    lon: c.lon, lat: c.lat, ...sekitar(c.lon, c.lat), sumber: c.sumber, catatanData: c.catatan, perkiraan: !!c.perkiraan, berjalan: !!c.berjalan, kurasi: true, tampil: true,
  });
}

// gabungkan ke kandidat.json (ganti entri lahan lama)
const ka = rd(D + 'kandidat.json').filter((c) => c.jenis !== 'lahan');
writeFileSync(D + 'kandidat.json', JSON.stringify([...ka, ...out.map(({ _ring, ...c }) => c)]));
writeFileSync(D + 'lahan.geojson', JSON.stringify({
  type: 'FeatureCollection',
  features: out.filter((c) => c._ring).map((c) => ({ type: 'Feature', properties: { id: c.id }, geometry: { type: 'Polygon', coordinates: [c._ring.map(([x, y]) => [r5(x), r5(y)])] } })),
}));
mkdirSync('pipeline/out', { recursive: true });
const q = (v) => (v == null ? '' : /[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v);
writeFileSync('pipeline/out/lahan_untuk_sheet.csv', ['id,tampil,nama_tampil,nama,kep,kota,kec,kel,lantai,tapak,unit,stasiun_terdekat,jarak_stasiun_m,lon,lat,catatan',
  ...out.map((c) => [c.id, 'ya', c.nama, c.nama, c.kep, c.kota, c.kec, '', '', c.luas, c.unit, c.st[0][0], c.st[0][2], c.lon, c.lat, ''].map(q).join(','))].join('\n'));

const per = {}; out.forEach((c) => { per[c.kota] = (per[c.kota] || 0) + 1; });
console.log('greenfield OSM', gf.length, '→ lolos', osm.length, '| ditolak', alasan, '| kurasi', kurasi.length, '| per kota', per,
  '| total ha', Math.round(out.reduce((s, c) => s + c.luas, 0) / 1e4));
