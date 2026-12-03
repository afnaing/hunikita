'use client';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import maplibregl from 'maplibre-gl';
import { A0, PINGGIRAN, KANTOR_CEPAT } from '@/lib/asumsi';
import { JEN, hav, rp, tipeAuto, skema, nilai, perjalanan, sekarang, pinggiran } from '@/lib/calc';
import { FloorPlan, UnitPlan } from '@/components/Plans';

const STYLE = 'https://tiles.openfreemap.org/styles/positron';
const BLANK = { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eef1f5' } }] };
const MODA_COL = { MRT: '#0a5cff', KRL: '#e6261f', LRT: '#ffb400' };
const KH = ['Keamanan & struktur gedung', 'Ukuran unit', 'Status kepemilikan', 'Sekolah & lingkungan', 'Parkir', 'Proses seleksi penghuni', 'Biaya pengelolaan (IPL)', 'Lainnya'];
const PRIO = ['Dekat kantor', 'Biaya paling murah', 'Unit lebih luas', 'Bisa jadi milik'];
const NAMES = ['Kantor', 'Profil', 'Pilihan', 'Banding', 'Pendapat'];
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const P0 = { kantor: null, pasangan: null, adaP: false, status: 'menikah', anak: ['SD'], inc: 13.5, sewa: 3.5, tempuh: 55, moda: 'motor', tipe: null, skema: null, maxMenit: 45, pick: null, ping: null };

/* ---------------- data ---------------- */
function useData() {
  const [d, setD] = useState(null);
  useEffect(() => {
    const get = (f) => fetch('/data/' + f).then((r) => r.json());
    Promise.all([get('kandidat.json'), get('stasiun.json'), get('kecamatan.geojson'), get('kota.geojson'), fetch('/api/config').then((r) => r.json()).catch(() => ({ sumber: 'bawaan' }))])
      .then(([kand, st, kec, kota, cfg]) => {
        const A = { ...A0, ...(cfg.asumsi || {}) };
        const useSheet = cfg.kandidat && Object.keys(cfg.kandidat).length > 0;
        const cand = kand.map((c) => {
          const s = useSheet ? cfg.kandidat[c.id] : null;
          return { ...c, nama: (s && s.nama) || c.nama, catatan: s?.catatan || '', tampil: useSheet ? !!s?.tampil : c.tampil };
        }).filter((c) => c.tampil);
        setD({ A, cand, st, kec, kota, sumber: cfg.sumber });
      });
  }, []);
  return d;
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
      <div className="row" style={{ marginTop: 8 }}>
        <button className="btn ghost sm" onClick={onMapPick} aria-pressed={picking}>{picking ? 'Ketuk peta… (batal)' : 'Pilih di peta'}</button>
      </div>
      {value && <div className="sel-loc"><span className="pin" style={{ background: color }}><i>{letter}</i></span><span>{value.n}</span></div>}
    </div>
  );
}

/* ---------------- main ---------------- */
export default function App() {
  const D = useData();
  const [p, setP] = useState(P0);
  const [step, setStep] = useState(1); const [maxStep, setMaxStep] = useState(1);
  const [picking, setPicking] = useState(null);
  const [sheet, setSheet] = useState('');
  const [showHalte, setShowHalte] = useState(false);
  const [f, setF] = useState({ minat: 0, skema: null, maks: '', prioritas: '', khawatir: [], kom: '', nama: '', hp: '' });
  const [kirim, setKirim] = useState({ s: '', msg: '' });
  const up = (o) => setP((x) => ({ ...x, ...o }));
  const mapEl = useRef(); const map = useRef(); const markers = useRef([]); const omk = useRef([]); const ready = useRef(false); const pickRef = useRef(null);
  pickRef.current = picking;

  useEffect(() => { const s = store.get('hk-profil'); if (s) setP((x) => ({ ...x, ...s, pick: null })); }, []);
  useEffect(() => { store.set('hk-profil', { ...p, pick: null }); }, [p]);

  const A = D?.A || A0;
  const tipe = p.tipe || tipeAuto(p);
  const sk = useMemo(() => skema(A, p, tipe), [A, p, tipe]);
  const skAktif = sk.find((s) => s.k === p.skema && s.ok) || sk.find((s) => s.k === 'C' && s.ok) || sk.find((s) => s.k === 'B' && s.ok) || sk[0];
  const ranked = useMemo(() => (D && p.kantor ? D.cand.map((c) => nilai(A, p, c)).sort((a, b) => b.skor - a.skor) : []), [D, A, p]);
  const cocok = ranked.filter((r) => Math.max(...r.tr.map((t) => t.menit)) <= p.maxMenit);
  const sel = ranked.find((r) => r.c.id === p.pick);
  const stIdx = useMemo(() => Object.fromEntries((D?.st || []).map((s) => [s[0], { lon: s[2], lat: s[3] }])), [D]);

  /* ---------- map init ---------- */
  useEffect(() => {
    if (!D || map.current) return;
    const m = new maplibregl.Map({ container: mapEl.current, style: STYLE, center: [106.83, -6.24], zoom: 11, attributionControl: { compact: true } });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
    const ro = new ResizeObserver(() => m.resize()); ro.observe(mapEl.current);
    let loaded = false;
    const fb = setTimeout(() => { if (!loaded) m.setStyle(BLANK); }, 7000);
    const addLayers = () => {
      loaded = true; clearTimeout(fb);
      const hasGlyph = !!m.getStyle().glyphs;
      m.addSource('kota', { type: 'geojson', data: D.kota });
      m.addSource('kec', { type: 'geojson', data: D.kec });
      m.addLayer({ id: 'kec-line', type: 'line', source: 'kec', paint: { 'line-color': '#8b95a5', 'line-width': 0.7, 'line-dasharray': [2, 2] } });
      m.addLayer({ id: 'kota-line', type: 'line', source: 'kota', paint: { 'line-color': '#121418', 'line-width': 1.6, 'line-opacity': 0.55 } });
      m.addSource('st', { type: 'geojson', data: { type: 'FeatureCollection', features: D.st.map((s) => ({ type: 'Feature', properties: { n: s[0], m: s[1] }, geometry: { type: 'Point', coordinates: [s[2], s[3]] } })) } });
      m.addSource('halte', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addSource('fac', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addSource('route', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addSource('ring', { type: 'geojson', data: { type: 'FeatureCollection', features: [] } });
      m.addLayer({ id: 'ring', type: 'line', source: 'ring', paint: { 'line-color': '#e6261f', 'line-width': 1.5, 'line-dasharray': [3, 2] } });
      m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 3, 'line-dasharray': [2, 1.5] } });
      m.addLayer({ id: 'halte', type: 'circle', source: 'halte', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 15, 4], 'circle-color': '#5b6270', 'circle-opacity': 0.7 } });
      m.addLayer({ id: 'fac', type: 'circle', source: 'fac', paint: { 'circle-radius': 4.5, 'circle-color': ['match', ['get', 't'], 'sekolah', '#00a05a', '#e6261f'], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.2 } });
      m.addLayer({ id: 'st', type: 'circle', source: 'st', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 3, 15, 7], 'circle-color': ['match', ['get', 'm'], 'MRT', MODA_COL.MRT, 'LRT', MODA_COL.LRT, MODA_COL.KRL], 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      if (hasGlyph) m.addLayer({ id: 'st-lab', type: 'symbol', source: 'st', minzoom: 12.5, layout: { 'text-field': ['get', 'n'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': '#121418', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });
      const pop = new maplibregl.Popup({ closeButton: false, offset: 10 });
      for (const id of ['st', 'fac']) {
        m.on('mouseenter', id, (e) => { m.getCanvas().style.cursor = 'pointer'; const pr = e.features[0].properties; pop.setLngLat(e.lngLat).setText(pr.m ? `${pr.n} (${pr.m})` : pr.n).addTo(m); });
        m.on('mouseleave', id, () => { m.getCanvas().style.cursor = ''; pop.remove(); });
      }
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
  const [tick, setTick] = useState(0);

  /* ---------- map sync ---------- */
  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    // office pins
    omk.current.forEach((x) => x.remove()); omk.current = [];
    [['kantor', '#0a5cff', 'K'], ['pasangan', '#c48a00', 'P']].forEach(([k, c, l]) => {
      const o = p[k]; if (!o || (k === 'pasangan' && !p.adaP)) return;
      const el = document.createElement('div'); el.className = 'opin'; el.style.background = c; el.innerHTML = `<i>${l}</i>`; el.title = o.n;
      omk.current.push(new maplibregl.Marker({ element: el, anchor: 'bottom-left', offset: [-4, 0] }).setLngLat([o.lon, o.lat]).addTo(m));
    });
    // candidates
    markers.current.forEach((x) => x.remove()); markers.current = [];
    const rank = new Map(ranked.map((r, i) => [r.c.id, i + 1]));
    const ok = new Set(cocok.map((r) => r.c.id));
    (D?.cand || []).forEach((c) => {
      const el = document.createElement('div'); const r = rank.get(c.id); const isSel = c.id === p.pick;
      const dim = step >= 3 && !ok.has(c.id) && !isSel;
      el.className = 'mk' + (isSel ? ' sel' : '') + (dim ? ' dim' : '');
      el.textContent = step >= 3 && r && !dim ? r : ''; el.title = c.nama; el.setAttribute('role', 'button'); el.setAttribute('aria-label', c.nama);
      el.addEventListener('click', (ev) => { ev.stopPropagation(); if (!p.kantor) return; up({ pick: c.id }); go(4); });
      markers.current.push(new maplibregl.Marker({ element: el }).setLngLat([c.lon, c.lat]).addTo(m));
    });
    // routes / ring / facilities
    const focus = sel || (step === 3 ? cocok[0] : null);
    const feats = [];
    if (focus) [['kantor', '#0a5cff'], ['pasangan', '#c48a00']].forEach(([k, c]) => { const o = p[k]; if (o && (k === 'kantor' || p.adaP)) feats.push({ type: 'Feature', properties: { c }, geometry: { type: 'LineString', coordinates: [[focus.c.lon, focus.c.lat], [o.lon, o.lat]] } }); });
    if (step === 4 && sel && p.ping) { const s = stIdx[PINGGIRAN.find((x) => x.id === p.ping)?.stasiun]; if (s && p.kantor) feats.push({ type: 'Feature', properties: { c: '#8b95a5' }, geometry: { type: 'LineString', coordinates: [[s.lon, s.lat], [p.kantor.lon, p.kantor.lat]] } }); }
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
  }, [D, p, step, ranked, tick]);

  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    if (showHalte) loadLazy('halte.json').then((h) => m.getSource('halte')?.setData({ type: 'FeatureCollection', features: h.map((x) => ({ type: 'Feature', properties: { n: x[2] }, geometry: { type: 'Point', coordinates: [x[0], x[1]] } })) }));
    else m.getSource('halte')?.setData({ type: 'FeatureCollection', features: [] });
  }, [showHalte, tick]);

  // camera
  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    const pad = innerWidth > 760 ? { top: 60, bottom: 60, left: 480, right: 60 } : { top: 40, bottom: innerHeight * 0.6, left: 30, right: 30 };
    if (step === 4 && sel) { m.flyTo({ center: [sel.c.lon, sel.c.lat], zoom: 14.2, padding: pad, duration: 900 }); return; }
    const pts = [];
    if (step === 3) cocok.slice(0, 8).forEach((r) => pts.push([r.c.lon, r.c.lat]));
    if (p.kantor) pts.push([p.kantor.lon, p.kantor.lat]); if (p.adaP && p.pasangan) pts.push([p.pasangan.lon, p.pasangan.lat]);
    if (pts.length === 1) m.flyTo({ center: pts[0], zoom: 13, padding: pad, duration: 800 });
    else if (pts.length > 1) { const b = pts.reduce((bb, q) => bb.extend(q), new maplibregl.LngLatBounds(pts[0], pts[0])); m.fitBounds(b, { padding: pad, maxZoom: 14, duration: 800 }); }
  }, [step, p.pick, p.kantor, p.pasangan, p.adaP, tick, p.maxMenit]);

  /* ---------- nav ---------- */
  const go = useCallback((n) => { setStep(n); setMaxStep((m) => Math.max(m, n)); setPicking(null); document.querySelector('.pbody')?.scrollTo(0, 0); }, []);
  const canNext = step === 1 ? !!p.kantor && (!p.adaP || !!p.pasangan) : true;

  /* ---------- send ---------- */
  const flush = useCallback(async () => {
    const q = store.get('hk-antrian') || []; if (!q.length) return 0; const left = [];
    for (const r of q) { try { const x = await fetch('/api/tanggapan', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(r) }); if (!x.ok && x.status !== 400) left.push(r); } catch { left.push(r); } }
    store.set('hk-antrian', left); return left.length;
  }, []);
  useEffect(() => { flush(); const on = () => flush(); addEventListener('online', on); return () => removeEventListener('online', on); }, [flush]);
  const submit = async () => {
    if (!f.minat) { setKirim({ s: 'err', msg: 'Pilih dulu tingkat minat (1–5).' }); return; }
    const top = cocok[0]?.c || ranked[0]?.c;
    const rec = { id_klien: uid(), waktu: new Date().toLocaleString('id-ID'), inisial: f.nama, status: p.status, anak: p.anak.join(' + ') || '0', penghasilan_jt: p.inc, sewa_jt: p.sewa, tempuh_mnt: p.tempuh, moda: p.moda,
      kantor: p.kantor?.n, kantor_pasangan: p.adaP ? p.pasangan?.n : '', tipe, skema_dilihat: skAktif.k, rekomendasi_1: top?.nama || '', gedung_dilihat: sel?.c.nama || '',
      biaya_hunikita: Math.round(skAktif.biaya), menit_hunikita: sel ? Math.round(sel.tr[0].menit) : '', minat: f.minat, skema_pilihan: f.skema || skAktif.k, biaya_maks_jt: f.maks,
      prioritas: f.prioritas, kekhawatiran: f.khawatir.join('; '), komentar: f.kom, website: f.hp };
    setKirim({ s: 'busy', msg: '' });
    store.set('hk-antrian', [...(store.get('hk-antrian') || []), rec]);
    const left = await flush();
    setKirim(left ? { s: 'ok', msg: 'Tersimpan di perangkat ini dan akan dikirim otomatis saat koneksi ke Sheet tersedia.' } : { s: 'ok', msg: 'Terima kasih. Pendapat sudah tersimpan.' });
    setTimeout(() => { const b = document.querySelector('.pbody'); b?.scrollTo({ top: b.scrollHeight, behavior: 'smooth' }); }, 50);
  };
  const reset = () => { setP((x) => ({ ...P0, kantor: null })); setF({ minat: 0, skema: null, maks: '', prioritas: '', khawatir: [], kom: '', nama: '', hp: '' }); setKirim({ s: '', msg: '' }); setMaxStep(1); go(1); };

  if (!D) return <div className="stage"><div style={{ padding: 30 }} className="mut">Memuat peta dan data…</div></div>;

  /* ---------- panels ---------- */
  const now = sekarang(A, p);
  const inc = p.inc * 1e6;
  const mbr = p.status === 'menikah' ? A.mbrNikah : A.mbrLajang;
  const Steps = (
    <div className="steps"><span className="fill" style={{ width: `calc(${((step - 1) / 4) * 100}% - ${((step - 1) / 4) * 24}px)` }} />
      {NAMES.map((n, i) => <button key={n} className={i + 1 === step ? 'cur' : i + 1 < step ? 'done' : ''} disabled={i + 1 > maxStep || (i + 1 === 4 && !p.pick)} onClick={() => go(i + 1)}><b>{i + 1}</b>{n}</button>)}
    </div>
  );

  let body, foot;
  if (step === 1) {
    body = <>
      <h2 style={{ marginTop: 10 }}>Di mana Anda bekerja?</h2>
      <p className="mut">HUNIKITA mencari hunian program pemerintah yang dekat dengan kantor Anda.</p>
      <Search label="Kantor Anda" value={p.kantor} color="#0a5cff" letter="K" onPick={(v) => up({ kantor: v })} picking={picking === 'kantor'} onMapPick={() => setPicking(picking === 'kantor' ? null : 'kantor')} />
      {!p.kantor && <div className="f"><span className="note">Atau pilih cepat:</span><div className="chips" style={{ marginTop: 6 }}>{KANTOR_CEPAT.map((k) => <button key={k[0]} onClick={() => up({ kantor: { n: k[0], lon: k[1], lat: k[2] } })}>{k[0]}</button>)}</div></div>}
      <label className="row" style={{ fontWeight: 700, margin: '16px 0 0', cursor: 'pointer' }}><input type="checkbox" checked={p.adaP} onChange={(e) => up({ adaP: e.target.checked })} /> Pasangan juga bekerja</label>
      {p.adaP && <Search label="Kantor pasangan" value={p.pasangan} color="#c48a00" letter="P" onPick={(v) => up({ pasangan: v })} picking={picking === 'pasangan'} onMapPick={() => setPicking(picking === 'pasangan' ? null : 'pasangan')} />}
    </>;
    foot = <><span /><button className="btn" disabled={!canNext} onClick={() => go(2)}>Lanjut: profil keluarga →</button></>;
  } else if (step === 2) {
    body = <>
      <h2 style={{ marginTop: 10 }}>Profil keluarga & keuangan</h2>
      <div className="f"><span className="lab">Status</span><div className="seg">{['lajang', 'menikah'].map((v) => <button key={v} aria-pressed={p.status === v} onClick={() => up({ status: v, tipe: null })}>{v === 'lajang' ? 'Lajang' : 'Menikah'}</button>)}</div></div>
      <div className="f"><span className="lab">Anak</span>
        <div className="row"><button className="btn ghost sm" aria-label="Kurangi anak" onClick={() => up({ anak: p.anak.slice(0, -1), tipe: null })}>−</button><b style={{ minWidth: '2ch', textAlign: 'center' }}>{p.anak.length}</b><button className="btn ghost sm" aria-label="Tambah anak" onClick={() => p.anak.length < 5 && up({ anak: [...p.anak, 'SD'], tipe: null })}>+</button><span className="note">jenjang anak menentukan sekolah terdekat</span></div>
        {p.anak.map((j, i) => <div key={i} className="row" style={{ marginTop: 6 }}><span className="mut" style={{ width: 60 }}>Anak {i + 1}</span><select style={{ flex: 1 }} value={j} onChange={(e) => up({ anak: p.anak.map((x, k) => (k === i ? e.target.value : x)) })}>{JEN.map((x) => <option key={x}>{x}</option>)}</select></div>)}
      </div>
      <div className="f"><label className="lab" htmlFor="inc">Penghasilan rumah tangga: Rp {p.inc.toLocaleString('id-ID')} juta/bulan</label><input id="inc" type="range" min="6" max="25" step="0.5" value={p.inc} onChange={(e) => up({ inc: +e.target.value })} />
        <span className="note">{p.inc <= mbr ? `Termasuk MBR (batas Rp ${mbr} jt, ${p.status}).` : p.inc <= A.batasProgram ? `Di atas batas MBR Rp ${mbr} jt — kelompok "missing middle".` : `Di atas sasaran program (Rp ${A.batasProgram} jt).`}</span></div>
      <div className="row" style={{ gap: 10 }}>
        <div style={{ flex: '1 1 150px' }}><label className="lab" htmlFor="sewa">Sewa/kontrak sekarang (Rp juta/bln)</label><input id="sewa" type="number" min="0" step="0.1" inputMode="decimal" value={p.sewa} onChange={(e) => up({ sewa: Math.max(0, +e.target.value || 0) })} /></div>
        <div style={{ flex: '1 1 150px' }}><label className="lab" htmlFor="tmp">Waktu ke kantor sekarang (menit, sekali jalan)</label><input id="tmp" type="number" min="0" step="5" inputMode="numeric" value={p.tempuh} onChange={(e) => up({ tempuh: Math.max(0, +e.target.value || 0) })} /></div>
      </div>
      <div className="f"><span className="lab">Moda harian</span><div className="seg">{[['transit', 'KRL/MRT/LRT'], ['motor', 'Motor'], ['mobil', 'Mobil']].map(([v, l]) => <button key={v} aria-pressed={p.moda === v} onClick={() => up({ moda: v })}>{l}</button>)}</div></div>
    </>;
    foot = <><button className="btn ghost" onClick={() => go(1)}>←</button><button className="btn" onClick={() => go(3)}>Lihat pilihan hunian →</button></>;
  } else if (step === 3) {
    body = <>
      <h2 style={{ marginTop: 10 }}>Pilihan hunian untuk Anda</h2>
      <div className="f"><span className="lab">Skema pembiayaan</span>
        <div className="skm">{sk.map((s) => <button key={s.k} aria-pressed={skAktif.k === s.k} disabled={!s.ok} onClick={() => up({ skema: s.k })} style={{ opacity: s.ok ? 1 : 0.5 }}>
          <b>{s.k}. {s.n}</b><strong>{rp(s.biaya)}</strong><small className="mut">{((s.biaya / inc) * 100).toFixed(0)}% penghasilan</small><br /><span className={'tag ' + (s.ok ? 'ok' : 'no')}>{s.ok ? 'Memenuhi' : 'Tidak memenuhi'}</span></button>)}</div>
        <p className="note">{skAktif.desc} {skAktif.syarat}.</p></div>
      <div className="f"><span className="lab">Tipe unit</span><div className="seg">{[21, 36, 45].map((v) => <button key={v} aria-pressed={tipe === v} onClick={() => up({ tipe: v })}>Tipe {v}</button>)}</div><span className="note">21 m² studio · 36 m² dua kamar · 45 m² tiga kamar</span></div>
      <div className="f"><label className="lab" htmlFor="mx">Waktu tempuh maksimal: {p.maxMenit} menit{p.adaP ? ' (Anda & pasangan)' : ''}</label><input id="mx" type="range" min="15" max="90" step="5" value={p.maxMenit} onChange={(e) => up({ maxMenit: +e.target.value })} /></div>
      <p style={{ fontWeight: 700 }}>{cocok.length} dari {ranked.length} gedung cocok <span className="note" style={{ fontWeight: 400 }}>· urut berdasarkan skor kecocokan</span></p>
      {cocok.length === 0 && <p className="note">Tidak ada gedung dalam {p.maxMenit} menit. Coba naikkan batas waktu tempuh.</p>}
      {cocok.slice(0, 12).map((r, i) => <button key={r.c.id} className="res" onClick={() => { up({ pick: r.c.id }); go(4); }}>
        <span className="n">{ranked.indexOf(r) + 1}</span>
        <span><b>{r.c.nama}</b><p className="mut">{r.c.kota ? 'Jakarta ' + r.c.kota : ''}{r.c.kec ? ' · ' + r.c.kec : ''} · {r.c.st[0][0]} {r.c.st[0][2]} m</p>
          <p>±{Math.round(r.tr[0].menit)} mnt ke kantor{r.tr[1] ? ` · ±${Math.round(r.tr[1].menit)} mnt pasangan` : ''} · ±{r.c.unit} unit</p></span>
        <span className="sc">{r.skor}<small>skor</small></span></button>)}
      <details className="note"><summary>Cara skor dihitung</summary><p>Waktu tempuh (45%; penuh bila ≤15 mnt, nol bila ≥60 mnt), akses stasiun & halte (20%), sekolah sesuai jenjang anak ≤1 km (20%, bila punya anak), RS & puskesmas ≤2 km (10%), kapasitas unit (5%). Waktu tempuh = jarak garis lurus × {A.detour} ÷ kecepatan rata-rata moda. Estimasi, bukan rute sebenarnya.</p></details>
    </>;
    foot = <><button className="btn ghost" onClick={() => go(2)}>←</button><span className="note" style={{ alignSelf: 'center' }}>Ketuk gedung untuk membandingkan</span></>;
  } else if (step === 4 && sel) {
    const c = sel.c, hkBiaya = skAktif.biaya, hkOng = sel.tr[0].ongkos * 2 * A.hariKerja;
    const pgOpt = PINGGIRAN.map((x) => ({ ...x, st: stIdx[x.stasiun] })).filter((x) => x.st).map((x) => ({ ...x, r: pinggiran(A, p, x.st) }));
    const pg = pgOpt.find((x) => x.id === p.ping) || pgOpt.sort((a, b) => a.r.menit - b.r.menit)[0];
    const col = [
      { h: 'Sekarang', biaya: now.biaya, ong: now.ongkosBln, menit: now.menit, stat: 'Sewa/kontrak', ok: '—' },
      { h: 'HUNIKITA', hk: true, biaya: hkBiaya, ong: hkOng, menit: sel.tr[0].menit, stat: skAktif.milik ? 'Jadi milik' : 'Sewa', ok: skAktif.ok ? 'Ya' : 'Tidak' },
      pg && { h: 'Rumah subsidi pinggiran', biaya: pg.r.biaya, ong: pg.r.ongkosBln, menit: pg.r.menit, stat: 'Milik (tapak)', ok: pg.r.ok ? 'Ya' : 'Tidak' },
    ].filter(Boolean);
    const jam = (m) => ((m * 2 * A.hariKerja) / 60).toFixed(0);
    const dJam = (now.menit - sel.tr[0].menit) * 2 * A.hariKerja / 60, dTot = hkBiaya + hkOng - (now.biaya + now.ongkosBln);
    body = <>
      <div className="row" style={{ marginTop: 12, gap: 6 }}><span className={'tag ' + (c.kep === 'pemerintah' ? 'gov' : '')}>{c.kep === 'pemerintah' ? 'Aset pemerintah' : 'Gedung swasta'}</span><span className="tag">Skor {sel.skor}</span></div>
      <h2 style={{ marginTop: 6 }}>{c.nama}</h2>
      <p className="mut" style={{ fontSize: 14 }}>{[c.kel && 'Kel. ' + c.kel, c.kec && 'Kec. ' + c.kec, c.kota && 'Jakarta ' + c.kota].filter(Boolean).join(', ')} · {c.kompleks ? 'kompleks' : c.lantai ? c.lantai + ' lantai' : '±4 lantai (perkiraan)'}</p>
      <p style={{ fontSize: 14 }}>{c.kep === 'pemerintah' ? 'Aset negara: dimanfaatkan atau dialihfungsikan tanpa biaya lahan, misalnya bila instansi pindah ke IKN.' : 'Gedung swasta: disewa jangka panjang atau dibeli pemerintah lewat APBN/APBD, atau melalui KPBU.'}{c.catatan ? ' ' + c.catatan : ''}</p>
      <div className="facts"><div><b style={{ color: dJam >= 0 ? 'var(--green)' : 'var(--red)' }}>{dJam >= 0 ? 'Hemat' : 'Tambah'} {Math.abs(dJam).toFixed(0)} jam</b>di jalan per bulan</div><div><b style={{ color: dTot <= 0 ? 'var(--green)' : 'var(--red)' }}>{dTot <= 0 ? '−' : '+'}{rp(Math.abs(dTot))}</b>hunian + transport per bulan</div></div>
      <div className="card"><h3>Bandingkan pilihan</h3>
        {pg && <div className="f" style={{ margin: '8px 0' }}><label className="lab" htmlFor="pg" style={{ fontSize: 13 }}>Pembanding pinggiran</label><select id="pg" value={pg.id} onChange={(e) => up({ ping: e.target.value })}>{pgOpt.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select></div>}
        <div className="scroll"><table className="cmp"><thead><tr><th></th>{col.map((x) => <th key={x.h} className={x.hk ? 'hk' : ''}>{x.h}</th>)}</tr></thead><tbody>
          <tr><td>Hunian/bulan</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{rp(x.biaya)}</td>)}</tr>
          <tr><td>Transport/bulan</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{rp(x.ong)}</td>)}</tr>
          <tr className="tot"><td>Total/bulan</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{rp(x.biaya + x.ong)}</td>)}</tr>
          <tr><td>% penghasilan</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{(((x.biaya + x.ong) / inc) * 100).toFixed(0)}%</td>)}</tr>
          <tr><td>Ke kantor (sekali)</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>±{Math.round(x.menit)} mnt</td>)}</tr>
          <tr><td>Di jalan/bulan</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{jam(x.menit)} jam</td>)}</tr>
          <tr><td>Status</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{x.stat}</td>)}</tr>
          <tr><td>Memenuhi syarat</td>{col.map((x) => <td key={x.h} className={x.hk ? 'hk' : ''}>{x.ok}</td>)}</tr>
        </tbody></table></div>
        <p className="note">HUNIKITA: Skema {skAktif.k} ({skAktif.n}), Tipe {tipe}. Pinggiran: rumah tapak subsidi {rp(A.hargaTapak)}, KPR 5% 20 tahun, naik KRL dari Stasiun {pg?.stasiun}. {A.hariKerja} hari kerja, pulang-pergi. Semua angka estimasi.</p>
      </div>
      <div className="card"><h3>Konsep alih fungsi</h3><div className="plans"><FloorPlan t={tipe} /><UnitPlan t={tipe} /></div><p className="note">Perkiraan kapasitas <b>±{c.unit} unit</b> (rata-rata 30 m²) bila 50% luas lantai dialihfungsikan. Ilustrasi, bukan desain teknis.</p></div>
      <div className="card"><h3>Sekitar gedung</h3>
        <div className="facts">{c.st.map((s) => <div key={s[0]}><b>{s[2]} m</b>{s[0]} ({s[1]})</div>)}<div><b>{c.halte500}</b>halte TransJakarta ≤500 m</div></div>
        <div className="facts">{JEN.map((j, i) => <div key={j}><b>{c.sk[i]}</b>{j} ≤1 km{c.skN[i] && <small>{c.skN[i][0]} · {c.skN[i][1]} m</small>}</div>)}</div>
        <div className="facts">{['Rumah sakit', 'Puskesmas'].map((j, i) => <div key={j}><b>{c.fk[i]}</b>{j} ≤2 km{c.fkN[i] && <small>{c.fkN[i][0]} · {c.fkN[i][1]} m</small>}</div>)}</div>
        <p className="note">Di peta: lingkaran merah = 1 km, titik hijau = sekolah, titik merah = RS/puskesmas.</p></div>
    </>;
    foot = <><button className="btn ghost" onClick={() => go(3)}>← Pilihan</button><button className="btn" onClick={() => go(5)}>Beri pendapat →</button></>;
  } else {
    body = <>
      <h2 style={{ marginTop: 10 }}>Pendapat Anda</h2>
      <p className="mut">Jawaban dipakai tim untuk tahap TEST. Tidak perlu nama lengkap.</p>
      <div className="f"><span className="lab">Seberapa mau Anda tinggal di gedung kantor yang dialihfungsikan menjadi hunian?</span>
        <div className="likert">{[1, 2, 3, 4, 5].map((i) => <button key={i} aria-pressed={f.minat === i} onClick={() => setF({ ...f, minat: i })}>{i}</button>)}</div>
        <div className="row note" style={{ justifyContent: 'space-between' }}><span>Sama sekali tidak</span><span>Sangat mau</span></div></div>
      <div className="f"><span className="lab">Skema yang paling Anda pilih</span><div className="chips">{[['A', 'A. Sewa'], ['B', 'B. Sewa-beli'], ['C', 'C. Milik subsidi'], ['-', 'Tidak ada']].map(([k, l]) => <button key={k} aria-pressed={(f.skema || skAktif.k) === k} onClick={() => setF({ ...f, skema: k })}>{l}</button>)}</div></div>
      <div className="f"><span className="lab">Yang paling penting bagi Anda</span><div className="chips">{PRIO.map((k) => <button key={k} aria-pressed={f.prioritas === k} onClick={() => setF({ ...f, prioritas: k })}>{k}</button>)}</div></div>
      <div className="f"><label className="lab" htmlFor="maks">Biaya hunian maksimal yang sanggup dibayar (Rp juta/bulan)</label><input id="maks" type="number" min="0" step="0.1" inputMode="decimal" value={f.maks} onChange={(e) => setF({ ...f, maks: e.target.value })} /></div>
      <div className="f"><span className="lab">Kekhawatiran terbesar</span><div className="chips">{KH.map((k) => <button key={k} aria-pressed={f.khawatir.includes(k)} onClick={() => setF({ ...f, khawatir: f.khawatir.includes(k) ? f.khawatir.filter((x) => x !== k) : [...f.khawatir, k] })}>{k}</button>)}</div></div>
      <div className="f"><label className="lab" htmlFor="kom">Komentar atau saran</label><textarea id="kom" maxLength={1000} value={f.kom} onChange={(e) => setF({ ...f, kom: e.target.value })} /></div>
      <div className="f"><label className="lab" htmlFor="nm">Inisial (opsional)</label><input id="nm" type="text" maxLength={20} autoComplete="off" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></div>
      <div className="hp" aria-hidden="true"><input tabIndex={-1} value={f.hp} onChange={(e) => setF({ ...f, hp: e.target.value })} /></div>
      {kirim.s === 'err' && <p className="errmsg">{kirim.msg}</p>}
      {kirim.s === 'ok' && <div className="okmsg">{kirim.msg}<div style={{ marginTop: 8 }}><button className="btn sm" onClick={reset}>Narasumber berikutnya</button></div></div>}
    </>;
    foot = <><button className="btn ghost" onClick={() => go(4)} disabled={!p.pick}>←</button><button className="btn" onClick={submit} disabled={kirim.s === 'busy' || kirim.s === 'ok'}>{kirim.s === 'busy' ? 'Menyimpan…' : 'Simpan pendapat'}</button></>;
  }

  return (
    <div className="stage">
      <div ref={mapEl} className="map" aria-label="Peta Jakarta" />
      {picking && <div className="hint">Ketuk lokasi kantor {picking === 'kantor' ? 'Anda' : 'pasangan'} di peta</div>}
      <div className="legend"><span><i style={{ background: MODA_COL.MRT }} />MRT</span><span><i style={{ background: MODA_COL.KRL }} />KRL</span><span><i style={{ background: MODA_COL.LRT }} />LRT</span><span><i style={{ background: '#121418', borderRadius: 2 }} />Gedung kandidat</span><label><input type="checkbox" checked={showHalte} onChange={(e) => setShowHalte(e.target.checked)} /> Halte TransJakarta</label></div>
      <section className={'panel ' + sheet} aria-label="Langkah">
        <button className="grab" aria-label="Ubah tinggi panel" onClick={() => setSheet(sheet === '' ? 'full' : sheet === 'full' ? 'min' : '')}><span /></button>
        <div className="phead">{Steps}</div>
        <div className="pbody">{body}</div>
        <div className="pfoot">{foot}</div>
      </section>
    </div>
  );
}
