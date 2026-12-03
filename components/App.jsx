'use client';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import Link from 'next/link';
import { A0, PINGGIRAN, KANTOR_CEPAT } from '@/lib/asumsi';
import { JEN, ANAK, anakIdx, normAnak, hav, rp, tipeAuto, skema, rekomendasi, nilai, nilaiArea, sekarang, pinggiran, biayaHunikita, mbrOf } from '@/lib/calc';
import { FloorPlan, UnitPlan } from '@/components/Plans';

const STYLE = 'https://tiles.openfreemap.org/styles/positron';
const BLANK = { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eef1f5' } }] };
const MODA_COL = { MRT: '#0a5cff', KRL: '#e6261f', LRT: '#ffb400' };
const KH = ['Keamanan & struktur gedung', 'Ukuran unit', 'Status kepemilikan', 'Sekolah & lingkungan', 'Parkir', 'Proses seleksi penghuni', 'Biaya pengelolaan (IPL)', 'Cicilan rumah lama', 'Lainnya'];
const PRIO = ['Dekat kantor', 'Biaya paling murah', 'Unit lebih luas', 'Bisa jadi milik'];
const NAMES = ['Kantor', 'Profil', 'Area', 'Solusi'];
const HUNIAN = [['sewa', 'Sewa / kontrak / kos'], ['kpr', 'Cicil KPR / rumah sendiri'], ['keluarga', 'Tinggal dengan keluarga']];
const PROTO = <><b>PROTOTYPE</b> - bukan layanan resmi. <Link href="/kebijakan#ketentuan">Ketentuan</Link> · <Link href="/kebijakan#bantuan">Bantuan</Link></>;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const pinSvg = (c, l) => `<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39C15 39 2 23.5 2 14.5a13 13 0 0 1 26 0C28 23.5 15 39 15 39Z" fill="${c}" stroke="#fff" stroke-width="2.5"/><text x="15" y="19.5" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${l}</text></svg>`;
const Pin = ({ c, l }) => <span className="pin" dangerouslySetInnerHTML={{ __html: pinSvg(c, l) }} />;
const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-');
const P0 = { kantor: null, pasangan: null, adaP: false, status: 'menikah', anak: ['SD'], inc: 13.5, hunian: 'sewa', sewa: 3.5, sewaLama: 0, tempuh: 55, moda: 'motor', tipe: null, skema: null, maxMenit: 45, area: null, pick: null, ping: null };
const F0 = { minat: 0, skema: null, maks: '', prioritas: '', khawatir: [], khLain: '', kom: '', nama: '', hp: '', email: '' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SHEET_FOR_STEP = { 1: 'half', 2: 'full', 3: 'half', 4: 'full' };

/* ---------------- data ---------------- */
function useData() {
  const [d, setD] = useState(null);
  const [cfg, setCfg] = useState(null);
  useEffect(() => {
    const get = (f) => fetch('/data/' + f).then((r) => r.json());
    Promise.all([get('kandidat.json'), get('stasiun.json'), get('kecamatan.geojson'), get('kota.geojson'), get('area.json'), get('mask.geojson')])
      .then(([kand, st, kec, kota, area, mask]) => {
        const kecF = { ...kec, features: kec.features.map((f) => ({ ...f, properties: { ...f.properties, id: slug(f.properties.nama) } })) };
        setD({ kand, st, kec: kecF, kota, area, mask });
      });
    // asumsi & kurasi kandidat dari Sheet: tidak menahan peta; diterapkan begitu tiba
    fetch('/api/config').then((r) => r.json()).catch(() => ({ sumber: 'bawaan' })).then(setCfg);
  }, []);
  return useMemo(() => {
    if (!d) return null;
    const c = cfg || {};
    const A = { ...A0, ...(c.asumsi || {}) };
    const useSheet = c.kandidat && Object.keys(c.kandidat).length > 0;
    const all = d.kand.map((k) => {
      const s = useSheet ? c.kandidat[k.id] : null;
      return { ...k, nama: (s && s.nama) || k.nama, catatan: s?.catatan || '', tampil: useSheet ? !!s?.tampil : k.tampil };
    });
    const unit = Object.fromEntries(all.map((k) => [k.id, k.unit]));
    return { ...d, A, all, cand: all.filter((k) => k.tampil), unit, sumber: c.sumber };
  }, [d, cfg]);
}
let lazy = {};
const loadLazy = (f) => (lazy[f] ||= fetch('/data/' + f).then((r) => r.json()));

/* ---------------- search ---------------- */
function Search({ value, onPick, label, color, letter, onMapPick, picking }) {
  const [q, setQ] = useState(''); const [res, setRes] = useState([]); const [hl, setHl] = useState(0); const t = useRef();
  useEffect(() => {
    clearTimeout(t.current);
    const s = q.trim().toLowerCase(); if (s.length < 2) { setRes([]); return; }
    t.current = setTimeout(async () => {
      const toks = s.split(/\s+/);
      const loc = (await loadLazy('tempat.json')).filter((x) => { const n = x[0].toLowerCase(); return toks.every((k) => n.includes(k)); })
        .sort((a, b) => (a[0].toLowerCase().startsWith(s) ? 0 : 1) - (b[0].toLowerCase().startsWith(s) ? 0 : 1) || a[0].length - b[0].length)
        .slice(0, 5).map((x) => ({ n: x[0], sub: x[1], lon: x[2], lat: x[3] }));
      setRes(loc); setHl(0);
      try {
        const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=6&lat=-6.22&lon=106.83&bbox=106.6,-6.45,107.05,-6.05`);
        const j = await r.json();
        const on = j.features.map((f) => { const p = f.properties; return { n: p.name || p.street || '', sub: [p.street && p.name ? p.street : '', p.district || p.locality, p.city].filter(Boolean).join(', '), lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }; })
          .filter((x) => x.n && !loc.some((l) => l.n.toLowerCase() === x.n.toLowerCase() && hav(l.lon, l.lat, x.lon, x.lat) < 0.3));
        setRes((cur) => (q.trim().toLowerCase() === s ? [...loc, ...on].slice(0, 9) : cur));
      } catch {}
    }, 280);
  }, [q]);
  const pick = (x) => { onPick({ n: x.n, lon: x.lon, lat: x.lat }); setQ(''); setRes([]); };
  return (
    <div className="f">
      <span className="lab">{label}</span>
      <div className="srch">
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6.5" fill="none" stroke="#121418" strokeWidth="2.4" /><path d="M13.5 13.5 19 19" stroke="#121418" strokeWidth="2.4" strokeLinecap="round" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari gedung, kawasan, atau jalan" aria-label={label} autoComplete="off"
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setHl((h) => Math.min(h + 1, res.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHl((h) => Math.max(h - 1, 0)); } else if (e.key === 'Enter' && res[hl]) { e.preventDefault(); pick(res[hl]); } else if (e.key === 'Escape') setRes([]); }} />
        {res.length > 0 && <div className="sug" role="listbox">{res.map((x, i) => <button key={i} className={i === hl ? 'hl' : ''} onMouseDown={(e) => { e.preventDefault(); pick(x); }}><span><b>{x.n}</b><br /><small>{x.sub}</small></span></button>)}</div>}
      </div>
      <div className="row" style={{ marginTop: 6 }}>
        <button className="btn ghost sm" onClick={onMapPick} aria-pressed={picking}>{picking ? 'Ketuk peta… (batal)' : 'Pilih di peta'}</button>
        {value && <div className="sel-loc"><Pin c={color} l={letter} /><span>{value.n}</span></div>}
      </div>
    </div>
  );
}

/** Input Rupiah berformat (2.500.000); nilai disimpan dalam juta */
const Uang = ({ id, label, value, onChange, unit = '/bln' }) => (
  <div className="fld"><label className="lab" htmlFor={id}>{label}</label>
    <div className="unit rp"><b>Rp</b><input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder="0"
      value={value === '' || value == null ? '' : Math.round(value * 1e6).toLocaleString('id-ID')}
      onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 10); onChange(d ? +d / 1e6 : ''); }} /><span>{unit}</span></div></div>
);
const Num = ({ id, label, value, onChange, step = 0.1, unit }) => (
  <div className="fld"><label className="lab" htmlFor={id}>{label}</label>
    <div className="unit"><input id={id} type="number" min="0" step={step} inputMode="decimal" value={value} onChange={(e) => onChange(Math.max(0, +e.target.value || 0))} />{unit && <span>{unit}</span>}</div></div>
);

/* ---------------- main ---------------- */
export default function App() {
  const D = useData();
  const [p, setP] = useState(() => { const s = store.get('hk-profil'); return s ? { ...P0, ...s, anak: (s.anak || []).map(normAnak), area: null, pick: null } : P0; });
  const [step, setStep] = useState(1); const [maxStep, setMaxStep] = useState(1);
  const [picking, setPicking] = useState(null);
  const [sheet, setSheet] = useState('half'); const [dragH, setDragH] = useState(null);
  const [legend, setLegend] = useState(false);
  const [showHalte, setShowHalte] = useState(false);
  const [f, setF] = useState(F0);
  const [aju, setAju] = useState({ s: '', ref: '', msg: '' });
  const [fb, setFb] = useState({ s: '', msg: '' });
  const [sesi, setSesi] = useState(uid);
  const up = (o) => setP((x) => ({ ...x, ...o }));
  const stageEl = useRef(); const mapEl = useRef(); const map = useRef(); const markers = useRef([]); const ready = useRef(false); const pickRef = useRef(null); const stepRef = useRef(1); const bodyEl = useRef();
  pickRef.current = picking; stepRef.current = step;

  useEffect(() => { store.set('hk-profil', { ...p, area: null, pick: null }); }, [p]);

  const A = D?.A || A0;
  const tipe = p.tipe || tipeAuto(p);
  const areas = useMemo(() => (D && p.kantor ? D.area.map((a) => nilaiArea(A, p, a, (id) => D.unit[id])).sort((x, y) => y.skor - x.skor || x.t - y.t) : []), [D, A, p.kantor, p.pasangan, p.adaP, p.moda, p.anak]);
  const cocok = areas.filter((r) => r.tMax <= p.maxMenit);
  const rankOf = useMemo(() => new Map(areas.map((r, i) => [r.a.id, i + 1])), [areas]);
  const ar = areas.find((r) => r.a.id === p.area);
  const gedung = useMemo(() => (D && ar ? D.cand.filter((c) => ar.a.kand.includes(c.id)).map((c) => nilai(A, p, c)).sort((x, y) => y.skor - x.skor) : []), [D, A, ar, p]);
  const sel = gedung.find((r) => r.c.id === p.pick);
  const stIdx = useMemo(() => Object.fromEntries((D?.st || []).map((s) => [s[0], { lon: s[2], lat: s[3] }])), [D]);
  const kota = ar?.a.kota || 'Selatan';
  const sk = useMemo(() => skema(A, p, tipe, kota), [A, p, tipe, kota]);
  const rek = rekomendasi(sk, p.skema);
  const trip = sel ? { ...sel.tr[0], from: { lon: sel.c.lon, lat: sel.c.lat } } : ar?.tr[0];
  const tripP = sel ? sel.tr[1] : ar?.tr[1];

  /* ---------- map init ---------- */
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!D || map.current) return;
    const m = new maplibregl.Map({ container: mapEl.current, style: STYLE, center: [106.83, -6.24], zoom: 10.5, minZoom: 8.5, maxZoom: 17, maxBounds: [[106.1, -6.95], [107.45, -5.8]], attributionControl: { compact: true } });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    const ro = new ResizeObserver(() => m.resize()); ro.observe(mapEl.current);
    let loaded = false;
    const fb = setTimeout(() => { if (!loaded) m.setStyle(BLANK); }, 7000);
    const addLayers = () => {
      loaded = true; clearTimeout(fb);
      const hasGlyph = !!m.getStyle().glyphs;
      const empty = { type: 'FeatureCollection', features: [] };
      m.addSource('mask', { type: 'geojson', data: D.mask });
      m.addLayer({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#f4f6f9', 'fill-opacity': 0.72 } });
      m.addSource('kota', { type: 'geojson', data: D.kota });
      m.addSource('kec', { type: 'geojson', data: D.kec });
      m.addLayer({ id: 'kec-fill', type: 'fill', source: 'kec', paint: { 'fill-color': ['case', ['==', ['get', 'id'], ''], '#e6261f', '#0a5cff'], 'fill-opacity': 0 } });
      m.addLayer({ id: 'kec-line', type: 'line', source: 'kec', paint: { 'line-color': '#8b95a5', 'line-width': 0.7, 'line-dasharray': [2, 2] } });
      m.addLayer({ id: 'kota-line', type: 'line', source: 'kota', paint: { 'line-color': '#121418', 'line-width': 1.6, 'line-opacity': 0.55 } });
      m.addLayer({ id: 'kec-sel', type: 'line', source: 'kec', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': '#e6261f', 'line-width': 3 } });
      m.addSource('st', { type: 'geojson', data: { type: 'FeatureCollection', features: D.st.map((s) => ({ type: 'Feature', properties: { n: s[0], m: s[1] }, geometry: { type: 'Point', coordinates: [s[2], s[3]] } })) } });
      for (const id of ['halte', 'fac', 'route', 'ring']) m.addSource(id, { type: 'geojson', data: empty });
      m.addLayer({ id: 'ring', type: 'line', source: 'ring', paint: { 'line-color': '#e6261f', 'line-width': 1.5, 'line-dasharray': [3, 2] } });
      m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 3, 'line-dasharray': [2, 1.5] } });
      m.addLayer({ id: 'halte', type: 'circle', source: 'halte', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 15, 4], 'circle-color': '#5b6270', 'circle-opacity': 0.7 } });
      m.addLayer({ id: 'fac', type: 'circle', source: 'fac', paint: { 'circle-radius': 4.5, 'circle-color': ['match', ['get', 't'], 'sekolah', '#00a05a', '#e6261f'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } });
      m.addLayer({ id: 'st', type: 'circle', source: 'st', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 2.5, 15, 7], 'circle-color': ['match', ['get', 'm'], 'MRT', MODA_COL.MRT, 'LRT', MODA_COL.LRT, MODA_COL.KRL], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
      if (hasGlyph) {
        m.addLayer({ id: 'st-lab', type: 'symbol', source: 'st', minzoom: 12.5, layout: { 'text-field': ['get', 'n'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': '#121418', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });
        m.addLayer({ id: 'kec-lab', type: 'symbol', source: 'kec', minzoom: 11.3, layout: { 'text-field': ['get', 'nama'], 'text-size': 11, 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': '#5b6270', 'text-halo-color': '#fff', 'text-halo-width': 1.2 } });
      }
      const pop = new maplibregl.Popup({ closeButton: false, offset: 10 });
      for (const id of ['st', 'fac']) {
        m.on('mouseenter', id, (e) => { m.getCanvas().style.cursor = 'pointer'; const pr = e.features[0].properties; pop.setLngLat(e.lngLat).setText(pr.m ? `${pr.n} (${pr.m})` : pr.n).addTo(m); });
        m.on('mouseleave', id, () => { m.getCanvas().style.cursor = ''; pop.remove(); });
      }
      m.on('click', 'kec-fill', (e) => { if (pickRef.current || stepRef.current !== 3) return; const id = e.features[0]?.properties.id; if (id) setP((x) => ({ ...x, area: id, pick: null })); });
      ready.current = true; setTick((t) => t + 1);
    };
    m.on('style.load', addLayers);
    m.on('error', (e) => { if (!loaded && /style|fetch|Failed/i.test(String(e?.error?.message || ''))) { clearTimeout(fb); m.setStyle(BLANK); } });
    m.on('click', (e) => {
      const who = pickRef.current; if (!who) return;
      setP((x) => ({ ...x, [who]: { n: `Titik di peta (${e.lngLat.lat.toFixed(4)}, ${e.lngLat.lng.toFixed(4)})`, lon: e.lngLat.lng, lat: e.lngLat.lat }, ...(who === 'pasangan' ? { adaP: true } : {}) }));
      setPicking(null);
    });
    return () => { clearTimeout(fb); ro.disconnect(); };
  }, [D]);

  /* ---------- map sync ---------- */
  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    markers.current.forEach((x) => x.remove()); markers.current = [];
    const mk = (el, ll, anchor) => markers.current.push(new maplibregl.Marker({ element: el, ...(anchor ? { anchor } : {}) }).setLngLat(ll).addTo(m));
    // kantor
    [['kantor', '#0a5cff', 'K'], ['pasangan', '#c48a00', 'P']].forEach(([k, c, l]) => {
      const o = p[k]; if (!o || (k === 'pasangan' && !p.adaP)) return;
      const el = document.createElement('div'); el.className = 'opin'; el.innerHTML = pinSvg(c, l); el.title = o.n; mk(el, [o.lon, o.lat], 'bottom');
    });
    // area: isi warna sesuai kecocokan
    const ok = new Set(step >= 3 ? cocok.slice(0, 10).map((r) => r.a.id) : []);
    const selId = step >= 3 && p.area ? p.area : '';
    m.setPaintProperty('kec-fill', 'fill-color', ['case', ['==', ['get', 'id'], selId], '#e6261f', '#0a5cff']);
    m.setPaintProperty('kec-fill', 'fill-opacity', ['case', ['==', ['get', 'id'], selId], 0.16, ['in', ['get', 'id'], ['literal', [...ok]]], 0.1, 0]);
    m.setFilter('kec-sel', ['==', ['get', 'id'], selId]);
    if (step === 3) cocok.slice(0, 10).forEach((r) => {
      if (r.a.id === p.area) return;
      const el = document.createElement('button'); el.className = 'amk'; el.textContent = rankOf.get(r.a.id); el.title = r.a.nama; el.setAttribute('aria-label', 'Area ' + r.a.nama);
      el.addEventListener('click', (ev) => { ev.stopPropagation(); up({ area: r.a.id, pick: null }); });
      mk(el, r.a.anc);
    });
    // gedung contoh di area terpilih
    if (step >= 3 && ar) gedung.forEach((g) => {
      const el = document.createElement('button'); const isSel = g.c.id === p.pick;
      el.className = 'mk' + (isSel ? ' sel' : ''); el.title = g.c.nama; el.setAttribute('aria-label', 'Gedung contoh ' + g.c.nama);
      el.addEventListener('click', (ev) => { ev.stopPropagation(); up({ pick: isSel ? null : g.c.id }); });
      mk(el, [g.c.lon, g.c.lat]);
    });
    // rute
    const feats = [];
    const line = (a, b, c) => feats.push({ type: 'Feature', properties: { c }, geometry: { type: 'LineString', coordinates: [[a.lon, a.lat], [b.lon, b.lat]] } });
    if (step >= 3 && trip && p.kantor) { line(trip.from, p.kantor, '#0a5cff'); if (p.adaP && p.pasangan) line(sel ? trip.from : (ar.tr[1]?.from || trip.from), p.pasangan, '#c48a00'); }
    if (step === 4 && p.ping && p.kantor) { const s = stIdx[PINGGIRAN.find((x) => x.id === p.ping)?.stasiun]; if (s) line(s, p.kantor, '#8b95a5'); }
    m.getSource('route')?.setData({ type: 'FeatureCollection', features: feats });
    const ring = step === 4 && sel ? [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * 2 * Math.PI; return [sel.c.lon + (Math.cos(a) / 110.57) / Math.cos((sel.c.lat * Math.PI) / 180), sel.c.lat + Math.sin(a) / 110.57]; })] } }] : [];
    m.getSource('ring')?.setData({ type: 'FeatureCollection', features: ring });
    if (step === 4 && sel) {
      Promise.all([loadLazy('sekolah.json'), loadLazy('faskes.json')]).then(([sc, fk]) => {
        const near = (x, y, km) => hav(sel.c.lon, sel.c.lat, x, y) <= km;
        const fe = [...sc.filter((s) => s[2] < 4 && near(s[0], s[1], 1)).map((s) => ({ type: 'Feature', properties: { t: 'sekolah', n: `${s[3]} (${JEN[s[2]]})` }, geometry: { type: 'Point', coordinates: [s[0], s[1]] } })),
          ...fk.filter((s) => s[2] < 2 && near(s[0], s[1], 2)).map((s) => ({ type: 'Feature', properties: { t: 'faskes', n: s[3] }, geometry: { type: 'Point', coordinates: [s[0], s[1]] } }))];
        m.getSource('fac')?.setData({ type: 'FeatureCollection', features: fe });
      });
    } else m.getSource('fac')?.setData({ type: 'FeatureCollection', features: [] });
  }, [D, p, step, areas, gedung, tick]);

  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    if (showHalte) loadLazy('halte.json').then((h) => m.getSource('halte')?.setData({ type: 'FeatureCollection', features: h.map((x) => ({ type: 'Feature', properties: { n: x[2] }, geometry: { type: 'Point', coordinates: [x[0], x[1]] } })) }));
    else m.getSource('halte')?.setData({ type: 'FeatureCollection', features: [] });
  }, [showHalte, tick]);

  // kamera
  const mobile = () => innerWidth <= 760;
  const padding = () => {
    if (!mobile()) return { top: 60, bottom: 60, left: 480, right: 60 };
    const ph = document.querySelector('.panel')?.getBoundingClientRect().height || innerHeight * 0.5;
    return { top: 50, bottom: Math.min(ph + 20, (stageEl.current?.clientHeight || innerHeight) - 140), left: 30, right: 30 };
  };
  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    const pad = padding();
    if (step === 4 && sel) { m.flyTo({ center: [sel.c.lon, sel.c.lat], zoom: 14.2, padding: pad, duration: 900 }); return; }
    const pts = [];
    if (step >= 3 && ar) { pts.push([ar.a.bb[0], ar.a.bb[1]], [ar.a.bb[2], ar.a.bb[3]]); }
    else if (step === 3) cocok.slice(0, 6).forEach((r) => pts.push(r.a.anc));
    if (p.kantor) pts.push([p.kantor.lon, p.kantor.lat]); if (p.adaP && p.pasangan) pts.push([p.pasangan.lon, p.pasangan.lat]);
    if (pts.length === 1) m.flyTo({ center: pts[0], zoom: 13, padding: pad, duration: 800 });
    else if (pts.length > 1) { m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); const b = pts.reduce((bb, q) => bb.extend(q), new maplibregl.LngLatBounds(pts[0], pts[0])); m.fitBounds(b, { padding: pad, maxZoom: 14, duration: 800 }); }
  }, [step, p.area, p.pick, p.kantor, p.pasangan, p.adaP, tick, p.maxMenit, sheet]);

  /* ---------- nav & lembar bawah ---------- */
  const go = useCallback((n) => { setStep(n); setMaxStep((m) => Math.max(m, n)); setPicking(null); setSheet(SHEET_FOR_STEP[n]); bodyEl.current?.scrollTo(0, 0); }, []);
  const canNext = step === 1 ? !!p.kantor && (!p.adaP || !!p.pasangan) : true;
  const drag = useRef(null);
  const onDown = (e) => { if (!mobile() || e.target.closest('button:not(.grab)')) return; const el = e.currentTarget.parentElement; drag.current = { y: e.clientY, h: el.getBoundingClientRect().height, moved: false }; try { e.currentTarget.setPointerCapture(e.pointerId); } catch {} };
  const onMove = (e) => { const d = drag.current; if (!d) return; const dy = d.y - e.clientY; if (Math.abs(dy) > 4) d.moved = true; if (d.moved) setDragH(Math.max(110, Math.min(d.h + dy, (stageEl.current?.clientHeight || innerHeight) - 8))); };
  const onUp = () => {
    const d = drag.current; drag.current = null; if (!d) return;
    const H = stageEl.current?.clientHeight || innerHeight;
    if (!d.moved) { setSheet((s) => (s === 'full' ? 'half' : s === 'half' ? 'peek' : 'half')); setDragH(null); return; }
    const h = dragH ?? d.h, snaps = [['peek', 150], ['half', H * 0.52], ['full', H - 8]];
    setSheet(snaps.reduce((a, b) => (Math.abs(b[1] - h) < Math.abs(a[1] - h) ? b : a))[0]); setDragH(null);
  };

  /* ---------- kirim ke Sheet ---------- */
  const flush = useCallback(async () => {
    const q = store.get('hk-antrian') || []; if (!q.length) return 0; const left = [];
    for (const r of q) { try { const x = await fetch('/api/tanggapan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) }); if (!x.ok && x.status !== 400) left.push(r); } catch { left.push(r); } }
    store.set('hk-antrian', left); return left.length;
  }, []);
  useEffect(() => { flush(); const on = () => flush(); addEventListener('online', on); return () => removeEventListener('online', on); }, [flush]);

  const now = D ? sekarang(A, p) : null;
  const record = (extra) => ({
    id_klien: sesi, waktu: new Date().toISOString(), status: p.status, anak: p.anak.join(' + ') || '0', penghasilan_jt: p.inc,
    hunian_sekarang: p.hunian, biaya_sekarang_jt: p.sewa, sewa_rumah_lama_jt: p.hunian === 'kpr' ? p.sewaLama : '', tempuh_mnt: p.tempuh, moda: p.moda,
    kantor: p.kantor?.n, kantor_pasangan: p.adaP ? p.pasangan?.n : '', maks_menit: p.maxMenit, area_teratas: cocok[0]?.a.nama || areas[0]?.a.nama || '',
    area_dipilih: ar?.a.nama || '', gedung_dilihat: sel?.c.nama || '', tipe, skema_rekomendasi: rek?.k || '-', skema_memenuhi: sk.filter((s) => s.ok).map((s) => s.k).join(',') || '-',
    biaya_hunikita: rek ? Math.round(biayaHunikita(p, rek).total) : '', persen_penghasilan: rek ? Math.round((biayaHunikita(p, rek).total / (p.inc * 1e6)) * 100) : '',
    menit_hunikita: trip ? Math.round(trip.menit) : '', ...extra,
  });
  const send = async (rec) => { store.set('hk-antrian', [...(store.get('hk-antrian') || []), rec]); return flush(); };
  const emailOk = !f.email.trim() || EMAIL.test(f.email.trim());
  const kontak = () => (f.email.trim() && emailOk ? { email: f.email.trim() } : {});
  const ajukan = async () => {
    if (!emailOk) { setAju({ ...aju, s: 'err', msg: 'Format email belum benar.' }); return; }
    const ref = aju.ref || 'HK-' + sesi.slice(0, 6).toUpperCase();
    setAju({ s: 'busy', ref, msg: '' });
    const left = await send(record({ ref, diajukan: 'ya', ...kontak() }));
    setAju({ s: 'ok', ref, msg: left ? 'Tersimpan di perangkat; akan terkirim otomatis saat koneksi tersedia.' : '' });
  };
  const kirimMasukan = async () => {
    if (!f.minat) { setFb({ s: 'err', msg: 'Pilih dulu tingkat minat (1–5).' }); return; }
    if (!emailOk) { setFb({ s: 'err', msg: 'Format email belum benar.' }); return; }
    const kh = f.khawatir.map((k) => (k === 'Lainnya' && f.khLain.trim() ? 'Lainnya: ' + f.khLain.trim() : k)).join('; ');
    setFb({ s: 'busy', msg: '' });
    const left = await send(record({ inisial: f.nama, minat: f.minat, skema_pilihan: f.skema || rek?.k || '-', biaya_maks_jt: f.maks, prioritas: f.prioritas, kekhawatiran: kh, komentar: f.kom, website: f.hp, ...kontak(), ...(aju.ref ? { ref: aju.ref, diajukan: 'ya' } : {}) }));
    setFb({ s: 'ok', msg: left ? 'Tersimpan di perangkat; akan terkirim otomatis saat koneksi tersedia.' : 'Terima kasih, masukan Anda tersimpan.' });
  };
  const reset = () => { setP({ ...P0 }); setF(F0); setAju({ s: '', ref: '', msg: '' }); setFb({ s: '', msg: '' }); setSesi(uid()); setMaxStep(1); go(1); };

  if (!D) return <div className="stage"><div style={{ padding: 30 }} className="mut">Memuat peta dan data…</div></div>;

  /* ---------- panel ---------- */
  const inc = p.inc * 1e6;
  const mbr = mbrOf(A, p);
  const Steps = (<>
    <div className="steps">
      <span className="fill" style={{ width: `calc(${((step - 1) / 3) * 100}% - ${((step - 1) / 3) * 24}px)` }} />
      {NAMES.map((n, i) => <button key={n} className={i + 1 === step ? 'cur' : i + 1 < step ? 'done' : ''} disabled={i + 1 > maxStep || (i + 1 === 4 && !p.area)} onClick={() => go(i + 1)}><b>{i + 1}</b>{n}</button>)}
    </div>
    <div className="stepline"><span>Langkah {step} dari 4 · <b>{NAMES[step - 1]}</b></span><i><span style={{ width: `${(step / 4) * 100}%` }} /></i></div>
  </>);

  let body, foot;
  if (step === 1) {
    body = <>
      <h2>Di mana Anda bekerja?</h2>
      <p className="mut">HUNIKITA mencarikan hunian program pemerintah yang dekat dengan kantor Anda, lalu menyusun rencana biaya dan cara mengaksesnya.</p>
      <Search label="Kantor Anda" value={p.kantor} color="#0a5cff" letter="K" onPick={(v) => up({ kantor: v, area: null, pick: null })} picking={picking === 'kantor'} onMapPick={() => setPicking(picking === 'kantor' ? null : 'kantor')} />
      {!p.kantor && <div className="f"><span className="note">Atau pilih cepat:</span><div className="chips" style={{ marginTop: 6 }}>{KANTOR_CEPAT.map((k) => <button key={k[0]} onClick={() => up({ kantor: { n: k[0], lon: k[1], lat: k[2] }, area: null, pick: null })}>{k[0]}</button>)}</div></div>}
      <label className="check"><input type="checkbox" checked={p.adaP} onChange={(e) => up({ adaP: e.target.checked })} /> Pasangan juga bekerja</label>
      {p.adaP && <Search label="Kantor pasangan" value={p.pasangan} color="#c48a00" letter="P" onPick={(v) => up({ pasangan: v })} picking={picking === 'pasangan'} onMapPick={() => setPicking(picking === 'pasangan' ? null : 'pasangan')} />}
      <p className="protonote">{PROTO}</p>
    </>;
    foot = <><span /><button className="btn" disabled={!canNext} onClick={() => go(2)}>Lanjut: profil →</button></>;
  } else if (step === 2) {
    body = <>
      <h2>Profil keluarga & keuangan</h2>
      <div className="f"><span className="lab">Status</span><div className="seg">{['lajang', 'menikah'].map((v) => <button key={v} aria-pressed={p.status === v} onClick={() => up({ status: v, tipe: null })}>{v === 'lajang' ? 'Lajang' : 'Menikah'}</button>)}</div></div>
      <div className="f"><div className="row between"><span className="lab" style={{ margin: 0 }}>Anak</span>
        <div className="row stepper"><button className="btn ghost sm" aria-label="Kurangi anak" onClick={() => up({ anak: p.anak.slice(0, -1), tipe: null })}>−</button><b>{p.anak.length}</b><button className="btn ghost sm" aria-label="Tambah anak" onClick={() => p.anak.length < 5 && up({ anak: [...p.anak, 'Balita'], tipe: null })}>+</button></div></div>
        {p.anak.map((j, i) => <div key={i} className="row anak"><span className="mut">Anak {i + 1}</span><select value={j} onChange={(e) => up({ anak: p.anak.map((x, k) => (k === i ? e.target.value : x)) })}>{ANAK.map((x) => <option key={x.k} value={x.k}>{x.l}</option>)}</select></div>)}
        {p.anak.length > 0 && <span className="note">Dipakai untuk menilai sekolah, PAUD, dan puskesmas di sekitar hunian.</span>}
      </div>
      <div className="f"><label className="lab" htmlFor="inc">Penghasilan rumah tangga: Rp {p.inc.toLocaleString('id-ID')} jt/bulan</label><input id="inc" type="range" min="6" max="25" step="0.5" value={p.inc} onChange={(e) => up({ inc: +e.target.value })} />
        <span className="note">{p.inc <= mbr ? `Termasuk MBR (batas Rp ${mbr} jt, ${p.status}).` : p.inc <= A.batasProgram ? `Di atas batas MBR Rp ${mbr} jt — kelompok "missing middle".` : `Di atas sasaran program (Rp ${A.batasProgram} jt).`}</span></div>
      <div className="f"><span className="lab">Tempat tinggal sekarang</span>
        <div className="opts">{HUNIAN.map(([v, l]) => <button key={v} aria-pressed={p.hunian === v} onClick={() => up({ hunian: v, sewa: v === 'keluarga' ? 0 : p.sewa || 3.5, skema: null })}>{l}</button>)}</div></div>
      <div className="grid2">
        {p.hunian !== 'keluarga'
          ? <Uang id="sewa" label={p.hunian === 'kpr' ? 'Cicilan KPR' : 'Sewa/kontrak'} value={p.sewa} onChange={(v) => up({ sewa: v || 0 })} />
          : <Uang id="sewa" label="Kontribusi ke keluarga" value={p.sewa} onChange={(v) => up({ sewa: v || 0 })} />}
        <Num id="tmp" label="Ke kantor (sekali jalan)" value={p.tempuh} step={5} onChange={(v) => up({ tempuh: v })} unit="mnt" />
      </div>
      {p.hunian === 'kpr' && <><Uang id="sl" label="Bila rumah lama disewakan, perkiraan sewanya" value={p.sewaLama} onChange={(v) => up({ sewaLama: v || 0 })} />
        <p className="note">Pemilik rumah tidak berhak atas skema kepemilikan bersubsidi (FLPP). HUNIKITA tetap bisa menawarkan <b>sewa terjangkau dekat kantor</b>; cicilan rumah lama ikut dihitung.</p></>}
      <div className="f"><span className="lab">Moda harian ke kantor</span><div className="seg">{[['transit', 'KRL/MRT/LRT'], ['motor', 'Motor'], ['mobil', 'Mobil']].map(([v, l]) => <button key={v} aria-pressed={p.moda === v} onClick={() => up({ moda: v })}>{l}</button>)}</div></div>
    </>;
    foot = <><button className="btn ghost" onClick={() => go(1)} aria-label="Kembali">←</button><button className="btn" onClick={() => go(3)}>Cari area hunian →</button></>;
  } else if (step === 3) {
    const areaCard = (r) => {
      const open = r.a.id === p.area, a = r.a;
      return (
        <div key={a.id} className={'area' + (open ? ' open' : '')}>
          <button className="ahead" onClick={() => up({ area: open ? null : a.id, pick: null })} aria-expanded={open}>
            <span className="n">{rankOf.get(a.id)}</span>
            <span><b>{a.nama}</b> <small className="mut">Jakarta {a.kota}</small>
              <p>±{Math.round(r.tr[0].menit)} mnt ke kantor{r.tr[1] ? ` · ±${Math.round(r.tr[1].menit)} mnt pasangan` : ''}</p>
              <p className="mut">{a.st.length ? `${a.st.length} stasiun` : `stasiun terdekat ${(a.stD / 1000).toFixed(1)} km`} · potensi ±{r.unit.toLocaleString('id-ID')} unit</p></span>
            <span className="sc">{r.skor}<small>skor</small></span>
          </button>
          {open && <div className="abody">
            <div className="facts">
              <div><b>{a.st.length || '—'}</b>{a.st.length ? a.st.slice(0, 3).map((s) => s[0]).join(', ') + (a.st.length > 3 ? '…' : '') : 'tidak ada stasiun di area'}</div>
              {p.anak.map((k, i) => { const j = anakIdx(k); return <div key={i}><b>{j < 0 ? a.fk[1] : a.sk[j]}</b>{j < 0 ? 'puskesmas (anak ' + (i + 1) + ', batita)' : JEN[j] + ' (anak ' + (i + 1) + ')'}</div>; })}
              <div><b>{a.fk[0]}</b>rumah sakit</div><div><b>{a.fk[1]}</b>puskesmas</div>
            </div>
            <p className="note">Potensi unit dari {a.kand.length} gedung terpetakan (ilustratif). Area tanpa gedung terpetakan tetap bisa dipasok dari lahan kosong atau penataan kawasan.</p>
            {gedung.length > 0 && <details className="gd" open={!!p.pick}><summary>Contoh gedung di area ini <span className="mut">(opsional, {gedung.length})</span></summary>
              {gedung.slice(0, 6).map((g) => <button key={g.c.id} className={'res' + (g.c.id === p.pick ? ' on' : '')} onClick={() => up({ pick: g.c.id === p.pick ? null : g.c.id })} aria-pressed={g.c.id === p.pick}>
                <span><b>{g.c.nama}</b><p className="mut">{g.c.kep === 'pemerintah' ? 'Aset pemerintah' : 'Gedung swasta'} · {g.c.st[0][0]} {g.c.st[0][2]} m · ±{g.c.unit} unit</p></span>
                <span className="sc">±{Math.round(g.tr[0].menit)}<small>mnt</small></span></button>)}
            </details>}
            <button className="btn wide" onClick={() => go(4)}>Lihat solusi di {a.nama} →</button>
          </div>}
        </div>
      );
    };
    body = <>
      <h2>Area hunian untuk Anda</h2>
      <div className="f"><label className="lab" htmlFor="mx">Waktu tempuh maksimal: {p.maxMenit} menit{p.adaP ? ' (Anda & pasangan)' : ''}</label><input id="mx" type="range" min="15" max="90" step="5" value={p.maxMenit} onChange={(e) => up({ maxMenit: +e.target.value })} /></div>
      <p className="cnt"><b>{cocok.length} dari {areas.length} kecamatan</b> masuk batas waktu · urut skor kecocokan</p>
      {cocok.length === 0 && <p className="note">Belum ada area dalam {p.maxMenit} menit. Naikkan batas waktu tempuh.</p>}
      {cocok.slice(0, 10).map(areaCard)}
      {ar && !cocok.slice(0, 10).includes(ar) && areaCard(ar)}
      <details className="note"><summary>Cara skor area dihitung</summary><p>Waktu tempuh ke kantor (50%; penuh bila ≤15 mnt, nol bila ≥75 mnt), jumlah stasiun di area (15%), sekolah/PAUD/puskesmas sesuai anak (15%), rumah sakit & puskesmas (10%), potensi unit dari gedung terpetakan (10%). Waktu tempuh = jarak garis lurus × {A.detour} ÷ kecepatan rata-rata moda, dari stasiun terbaik di area (KRL/MRT/LRT) atau dari titik tengah area. Estimasi, bukan rute sebenarnya.</p></details>
    </>;
    foot = <><button className="btn ghost" onClick={() => go(2)} aria-label="Kembali">←</button>{ar ? <button className="btn" onClick={() => go(4)}>Lihat solusi →</button> : <button className="btn" disabled={!cocok[0]} onClick={() => { up({ area: cocok[0].a.id, pick: null }); go(4); }}>Pakai area terbaik →</button>}</>;
  } else if (!ar) {
    body = <p className="mut">Pilih area hunian dulu di langkah 3.</p>;
    foot = <><button className="btn ghost" onClick={() => go(3)}>← Area</button><span /></>;
  } else {
    const a = ar.a, hk = rek ? biayaHunikita(p, rek) : null, hkOng = trip.ongkos * 2 * A.hariKerja;
    const pgOpt = PINGGIRAN.map((x) => ({ ...x, st: stIdx[x.stasiun] })).filter((x) => x.st).map((x) => ({ ...x, r: pinggiran(A, p, x.st) }));
    const pg = pgOpt.find((x) => x.id === p.ping) || [...pgOpt].sort((x, y) => x.r.menit - y.r.menit)[0];
    const col = [
      { h: 'Sekarang', biaya: now.biaya, ong: now.ongkosBln, menit: now.menit, stat: p.hunian === 'kpr' ? 'Milik (KPR)' : p.hunian === 'keluarga' ? 'Keluarga' : 'Sewa', ok: '—' },
      hk && { h: 'HUNIKITA', hk: true, biaya: hk.total, ong: hkOng, menit: trip.menit, stat: rek.milik ? 'Jadi milik' : 'Sewa', ok: 'Ya' },
      pg && { h: 'Subsidi pinggiran', biaya: pg.r.biaya, ong: pg.r.ongkosBln, menit: pg.r.menit, stat: 'Milik (tapak)', ok: pg.r.ok ? 'Ya' : 'Tidak' },
    ].filter(Boolean);
    const jam = (m) => ((m * 2 * A.hariKerja) / 60).toFixed(0);
    const dJam = ((now.menit - trip.menit) * 2 * A.hariKerja) / 60, dTot = hk ? hk.total + hkOng - (now.biaya + now.ongkosBln) : 0;
    const pct = hk ? (hk.total / inc) * 100 : 0;
    const dok = ['KTP & Kartu Keluarga', 'NPWP', 'Slip gaji 3 bulan terakhir', 'Surat keterangan kerja dari kantor', ...(rek?.milik ? ['Surat pernyataan belum memiliki rumah', 'Rekening koran 3 bulan'] : []), ...(p.hunian === 'kpr' ? ['Bukti cicilan rumah lama (untuk prioritas jarak)'] : [])];
    body = <>
      <h2>Solusi hunian Anda</h2>
      {rek ? <div className="plan">
        <span className="tag red">Rekomendasi</span>
        <h3>Skema {rek.k} · {rek.n}</h3>
        <p>Tipe {tipe} di <b>Kec. {a.nama}</b>, Jakarta {a.kota}{sel ? <> · gedung contoh <b>{sel.c.nama}</b></> : null}</p>
        <div className="kpi">
          <div><b>{rp(hk.total)}</b>per bulan · {pct.toFixed(0)}% penghasilan</div>
          <div><b>±{Math.round(trip.menit)} mnt</b>ke kantor{trip.from?.n ? ` dari St. ${trip.from.n}` : ''}{tripP ? ` · pasangan ±${Math.round(tripP.menit)}` : ''}</div>
          <div><b style={{ color: dJam >= 0 ? 'var(--green)' : 'var(--red)' }}>{dJam >= 0 ? 'Hemat' : 'Tambah'} {Math.abs(dJam).toFixed(0)} jam</b>di jalan per bulan</div>
          <div><b style={{ color: dTot <= 0 ? 'var(--green)' : 'var(--red)' }}>{dTot <= 0 ? '−' : '+'}{rp(Math.abs(dTot))}</b>hunian + transport vs sekarang</div>
        </div>
        <p className="note">Rincian: {rek.milik ? 'cicilan' : 'sewa'} {rp(hk.pokok)} + IPL {rp(hk.ipl)}{hk.lama ? ` + cicilan rumah lama ${rp(hk.lama)}${p.sewaLama ? ' (sudah dikurangi sewa rumah lama)' : ''}` : ''}. {pct > A.rasio ? `Melebihi batas sehat ${A.rasio}% penghasilan.` : `Di bawah batas sehat ${A.rasio}% penghasilan.`}</p>
      </div> : <div className="plan no"><h3>Belum ada skema yang memenuhi syarat</h3><p>{p.inc > A.batasProgram ? `Penghasilan Anda di atas batas program Rp ${A.batasProgram} jt. HUNIKITA diprioritaskan bagi pekerja berpenghasilan menengah.` : 'Lihat syarat tiap skema di bawah.'}</p></div>}

      <div className="f"><span className="lab">Tipe unit</span><div className="seg">{[21, 36, 45].map((v) => <button key={v} aria-pressed={tipe === v} onClick={() => up({ tipe: v })}>Tipe {v}</button>)}</div><span className="note">21 m² studio · 36 m² dua kamar · 45 m² tiga kamar</span></div>
      <div className="f"><span className="lab">Bandingkan skema</span>
        <div className="skm">{sk.map((s) => <button key={s.k} aria-pressed={rek?.k === s.k} disabled={!s.ok} onClick={() => up({ skema: s.k })}>
          <b>{s.k}. {s.n}</b><strong>{rp(s.biaya + s.ipl)}</strong><small className="mut">{(((s.biaya + s.ipl) / inc) * 100).toFixed(0)}% penghasilan</small><span className={'tag ' + (s.ok ? 'ok' : 'no')}>{s.ok ? 'Memenuhi' : 'Tidak memenuhi'}</span></button>)}</div>
        {(rek || sk[0]) && <><p className="note">{(rek || sk[0]).desc}</p>
          <ul className="cek">{sk.flatMap((s) => (s.k === (rek || sk[0]).k ? s.cek : [])).map(([ok, t], i) => <li key={i} className={ok ? 'y' : 'n'}>{t}</li>)}</ul></>}
      </div>

      <div className="card"><h3>Bandingkan dengan pilihan lain</h3>
        {pg && <div className="f" style={{ margin: '8px 0' }}><label className="lab" htmlFor="pg" style={{ fontSize: 13 }}>Pembanding rumah subsidi pinggiran</label><select id="pg" value={pg.id} onChange={(e) => up({ ping: e.target.value })}>{pgOpt.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select></div>}
        <div className="scroll"><table className="cmp"><thead><tr><th></th>{col.map((x) => <th key={x.h} className={x.hk ? 'hk' : ''}>{x.h}</th>)}</tr></thead><tbody>
          <tr><td>Hunian/bln</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{rp(x.biaya)}</td>)}</tr>
          <tr><td>Transport/bln</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{rp(x.ong)}</td>)}</tr>
          <tr className="tot"><td>Total/bln</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{rp(x.biaya + x.ong)}</td>)}</tr>
          <tr><td>% penghasilan</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{(((x.biaya + x.ong) / inc) * 100).toFixed(0)}%</td>)}</tr>
          <tr><td>Ke kantor</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>±{Math.round(x.menit)} mnt</td>)}</tr>
          <tr><td>Di jalan/bln</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{jam(x.menit)} jam</td>)}</tr>
          <tr><td>Status</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{x.stat}</td>)}</tr>
          <tr><td>Memenuhi syarat</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{x.ok}</td>)}</tr>
        </tbody></table></div>
        <p className="note">Pinggiran: rumah tapak subsidi {rp(A.hargaTapak)}, KPR {A.bungaC}% {A.tenorC} tahun, naik KRL dari Stasiun {pg?.stasiun}. {A.hariKerja} hari kerja, pulang-pergi. Semua angka estimasi.</p>
      </div>

      {sel ? <div className="card"><h3>Gedung contoh: {sel.c.nama}</h3>
        <p className="note">{sel.c.kep === 'pemerintah' ? 'Aset pemerintah — dimanfaatkan atau dialihfungsikan tanpa biaya lahan.' : 'Gedung swasta — disewa jangka panjang/dibeli pemerintah, atau lewat KPBU.'} {sel.c.lantai ? sel.c.lantai + ' lantai' : sel.c.kompleks ? 'Kompleks' : '±4 lantai (perkiraan)'} · ±{sel.c.unit} unit. {sel.c.catatan}</p>
        <div className="plans"><FloorPlan t={tipe} /><UnitPlan t={tipe} /></div>
        <div className="facts">{sel.c.st.map((s) => <div key={s[0]}><b>{s[2]} m</b>{s[0]} ({s[1]})</div>)}<div><b>{sel.c.halte500}</b>halte ≤500 m</div>
          {JEN.map((j, i) => <div key={j}><b>{sel.c.sk[i]}</b>{j} ≤1 km</div>)}{['Rumah sakit', 'Puskesmas'].map((j, i) => <div key={j}><b>{sel.c.fk[i]}</b>{j} ≤2 km</div>)}</div>
        <p className="note">Di peta: lingkaran merah = 1 km, titik hijau = sekolah, titik merah = RS/puskesmas. Ilustrasi, bukan desain teknis.</p>
      </div> : <div className="card"><h3>Tentang area {a.nama}</h3>
        <div className="facts"><div><b>{a.st.length || '—'}</b>{a.st.length ? 'stasiun di area' : `stasiun terdekat ${(a.stD / 1000).toFixed(1)} km`}</div><div><b>±{ar.unit.toLocaleString('id-ID')}</b>potensi unit dari {a.kand.length} gedung</div><div><b>{a.sk[0]}</b>PAUD/TK</div><div><b>{a.sk[1]}</b>SD</div><div><b>{a.fk[0]}</b>rumah sakit</div><div><b>{a.fk[1]}</b>puskesmas</div></div>
        {gedung.length > 0 && <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => go(3)}>Lihat contoh gedung alih fungsi di area ini</button>}
      </div>}

      <div className="card"><h3>Cara mengakses program</h3>
        <ol className="tl">
          <li><b>Daftar minat</b>lewat HUNIKITA: pilih area, tipe, dan skema.</li>
          <li><b>Verifikasi</b>penghasilan, tempat kerja, dan status kepemilikan rumah{rek?.k === 'C' ? ' (cek data FLPP/BP Tapera)' : ''}.</li>
          <li><b>Seleksi unit</b>prioritas jarak ke kantor dan keluarga dengan anak.</li>
          <li><b>{rek?.milik ? 'Akad KPR / perjanjian sewa-beli' : 'Perjanjian sewa'}</b>dengan operator (BUMN/BUMD perumahan).</li>
          <li><b>Serah terima</b>unit setelah renovasi alih fungsi selesai.</li>
        </ol>
        <span className="lab" style={{ marginTop: 10 }}>Dokumen yang perlu disiapkan</span>
        <ul className="dok">{dok.map((d) => <li key={d}>{d}</li>)}</ul>
        <p className="note">Alur layanan ilustratif untuk prototipe.</p>
      </div>

      <div className="card kontak"><h3>Agar bisa dihubungi kembali <span className="note">(opsional)</span></h3>
        <label className="lab" htmlFor="em" style={{ fontWeight: 600, fontSize: 13.5 }}>Email</label>
        <input id="em" type="email" inputMode="email" autoComplete="email" placeholder="nama@contoh.com" maxLength={120} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={!emailOk} />
        {!emailOk && <p className="errmsg" style={{ marginTop: 6, padding: 8 }}>Format email belum benar.</p>}
        <p className="note">Dengan mengisi email, Anda setuju dihubungi tim HUNIKITA untuk keperluan penelitian ini. Email tidak dibagikan ke pihak lain.</p>
      </div>
      {aju.s === 'err' && <p className="errmsg">{aju.msg}</p>}
      {aju.s === 'ok' && <div className="okmsg">Minat Anda tercatat dengan nomor <b>{aju.ref}</b> (simulasi). {f.email.trim() && emailOk ? `Kami akan menghubungi ${f.email.trim()} untuk verifikasi dokumen.` : 'Isi email di atas bila ingin dihubungi kembali.'} {aju.msg}</div>}

      <details className="card fbk" open={aju.s === 'ok'}>
        <summary><h3>Bantu kami menguji ide ini</h3><span className="note">opsional · ±30 detik</span></summary>
        <div className="f"><span className="lab">Seberapa mau Anda tinggal di gedung kantor yang dialihfungsikan menjadi hunian?</span>
          <div className="likert">{[1, 2, 3, 4, 5].map((i) => <button key={i} aria-pressed={f.minat === i} onClick={() => setF({ ...f, minat: i })}>{i}</button>)}</div>
          <div className="row note" style={{ justifyContent: 'space-between' }}><span>Sama sekali tidak</span><span>Sangat mau</span></div></div>
        <div className="f"><span className="lab">Skema yang paling Anda pilih</span><div className="chips">{[['A', 'A. Sewa'], ['B', 'B. Sewa-beli'], ['C', 'C. Milik subsidi'], ['-', 'Tidak ada']].map(([k, l]) => <button key={k} aria-pressed={(f.skema || rek?.k) === k} onClick={() => setF({ ...f, skema: k })}>{l}</button>)}</div></div>
        <div className="f"><span className="lab">Yang paling penting bagi Anda</span><div className="chips">{PRIO.map((k) => <button key={k} aria-pressed={f.prioritas === k} onClick={() => setF({ ...f, prioritas: k })}>{k}</button>)}</div></div>
        <Uang id="maks" label="Biaya hunian maksimal yang sanggup dibayar" value={f.maks} onChange={(v) => setF({ ...f, maks: v })} />
        <div className="f"><span className="lab">Kekhawatiran terbesar</span><div className="chips">{KH.map((k) => <button key={k} aria-pressed={f.khawatir.includes(k)} onClick={() => setF({ ...f, khawatir: f.khawatir.includes(k) ? f.khawatir.filter((x) => x !== k) : [...f.khawatir, k] })}>{k}</button>)}</div>
          {f.khawatir.includes('Lainnya') && <input type="text" aria-label="Kekhawatiran lainnya" placeholder="Tulis kekhawatiran Anda" maxLength={200} value={f.khLain} onChange={(e) => setF({ ...f, khLain: e.target.value })} style={{ marginTop: 8 }} />}</div>
        <div className="f"><label className="lab" htmlFor="kom">Komentar atau saran</label><textarea id="kom" maxLength={1000} value={f.kom} onChange={(e) => setF({ ...f, kom: e.target.value })} /></div>
        <div className="f"><label className="lab" htmlFor="nm">Inisial (opsional)</label><input id="nm" type="text" maxLength={20} autoComplete="off" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></div>
        <div className="hp" aria-hidden="true"><input tabIndex={-1} value={f.hp} onChange={(e) => setF({ ...f, hp: e.target.value })} /></div>
        {fb.s === 'err' && <p className="errmsg">{fb.msg}</p>}
        {fb.s === 'ok' ? <div className="okmsg">{fb.msg}</div> : <button className="btn ghost wide" onClick={kirimMasukan} disabled={fb.s === 'busy'}>{fb.s === 'busy' ? 'Mengirim…' : 'Kirim masukan'}</button>}
      </details>
      {(aju.s === 'ok' || fb.s === 'ok') && <div className="card"><button className="btn ghost wide" onClick={reset}>Mulai simulasi baru</button><p className="note">Mengosongkan semua isian di perangkat ini, misalnya untuk demo ke narasumber berikutnya. Data yang sudah terkirim tetap tersimpan.</p></div>}
      <p className="protonote">{PROTO}</p>
    </>;
    foot = <><button className="btn ghost" onClick={() => go(3)} aria-label="Kembali ke area">←</button>
      {aju.s === 'ok' ? <button className="btn ok" disabled>✓ Minat tercatat · {aju.ref}</button>
        : <button className="btn" onClick={ajukan} disabled={!rek || aju.s === 'busy'}>{aju.s === 'busy' ? 'Mengirim…' : 'Ajukan minat (simulasi)'}</button>}</>;
  }

  return (
    <div className="stage" ref={stageEl}>
      <div ref={mapEl} className="map" aria-label="Peta Jakarta" />
      {picking && <div className="hint">Ketuk lokasi kantor {picking === 'kantor' ? 'Anda' : 'pasangan'} di peta</div>}
      <div className={'legend' + (legend ? ' open' : '')}>
        <button className="ltog" onClick={() => setLegend(!legend)} aria-expanded={legend} aria-label="Keterangan peta">
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 1 6.5 10 11l9-4.5L10 2Zm-6.6 7.7L1 11l9 4.5 9-4.5-2.4-1.3L10 12.6 3.4 9.7Z" fill="currentColor" /></svg></button>
        <div className="lbody">
          <span><i style={{ background: MODA_COL.MRT }} />MRT</span><span><i style={{ background: MODA_COL.KRL }} />KRL</span><span><i style={{ background: MODA_COL.LRT }} />LRT</span>
          <span><i style={{ background: '#0a5cff', opacity: 0.35, borderRadius: 2 }} />Area cocok</span><span><i style={{ background: '#121418', borderRadius: 2 }} />Gedung contoh</span>
          <label><input type="checkbox" checked={showHalte} onChange={(e) => setShowHalte(e.target.checked)} /> Halte TransJakarta</label>
        </div>
      </div>
      <section className={'panel ' + sheet + (dragH ? ' dragging' : '')} style={dragH ? { height: dragH } : undefined} aria-label="Langkah">
        <div className="phead" onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
          <button className="grab" aria-label="Ubah tinggi panel"><span /></button>
          {Steps}
        </div>
        <div className="pbody" ref={bodyEl}>{body}</div>
        <div className="pfoot">{foot}</div>
      </section>
    </div>
  );
}
