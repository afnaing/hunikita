'use client';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
import maplibregl from 'maplibre-gl';
import { A0, PINGGIRAN, KANTOR_CEPAT } from '@/lib/asumsi';
import { JEN, ANAK, normAnak, hav, rp, rpPenuh, tipeAuto, mbrOf, kelayakan, opsiKpr, simulasi, bandingMengambang, nilaiLokasi, sekarang, pinggiran } from '@/lib/calc';
import { FloorPlan, UnitPlan } from '@/components/Plans';

const STYLE = 'https://tiles.openfreemap.org/styles/positron';
const BLANK = { version: 8, sources: {}, layers: [{ id: 'bg', type: 'background', paint: { 'background-color': '#eef1f5' } }] };
const MODA_COL = { MRT: '#0a5cff', KRL: '#e6261f', LRT: '#ffb400' };
const KH = ['Keamanan & struktur gedung', 'Ukuran unit', 'Lama tenor (40 tahun)', 'Sekolah & lingkungan', 'Parkir', 'Proses seleksi & verifikasi', 'Biaya pengelolaan (IPL)', 'Aturan wajib dihuni & jual kembali', 'Lainnya'];
const PRIO = ['Dekat kantor', 'Cicilan pasti (tetap)', 'Harga paling murah', 'Unit lebih luas', 'Kualitas lingkungan'];
const PASOKAN = [['Gedung alih fungsi', 'Gedung kantor yang dialihfungsikan', 'Lebih cepat siap, di tengah kota'], ['Bangunan baru di lahan kosong', 'Bangunan baru di lahan negara', 'Lebih lama dibangun, unit bisa lebih banyak'], ['Sama saja', 'Sama saja']];
const PAHAM = [['benar', 'Cicilan tetap tidak berubah sampai lunas; cicilan mengambang bisa naik saat bunga naik'], ['sama', 'Keduanya sama saja'], ['belum', 'Belum paham bedanya']];
const PESAN = [['ya', 'Ya, bersedia pra-pesan bila lokasi ini dibangun'], ['mungkin', 'Mungkin, perlu informasi lebih'], ['tidak', 'Tidak bersedia']];
// langkah internal: 1 profil, 2 kantor, 3 lokasi, 4 simulasi, 5 daftar → ditampilkan sebagai 4 langkah
const NAMES = ['Cek kelayakan', 'Lokasi dekat stasiun', 'Simulasi cicilan', 'Daftar minat'];
const dispOf = (s) => (s <= 2 ? 1 : s - 1);
const HUNIAN = [['sewa', 'Sewa/kos'], ['keluarga', 'Keluarga'], ['milik', 'Rumah sendiri']];
const MODA = [['transit', 'Transum'], ['motor', 'Motor'], ['mobil', 'Mobil']];
const YT = [['ya', 'Ya'], ['tidak', 'Tidak']];
const LAY0 = { MRT: true, KRL: true, LRT: true, gedung: true, lahan: true, sekolah: true, kesehatan: true, halte: false, radius: true };
const KETENTUAN = [['k1', 'Wajib dihuni sendiri', 'Unit untuk tempat tinggal keluarga pembeli, bukan investasi.'], ['k2', 'Tidak untuk sewa harian', 'Unit tidak boleh disewakan harian/mingguan agar lingkungan nyaman bagi keluarga.'], ['k3', 'Jual kembali dengan formula harga', 'Bila dijual, harga mengikuti formula program supaya unit tetap terjangkau bagi pembeli berikutnya.']];
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const pinSvg = (c, l) => `<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39C15 39 2 23.5 2 14.5a13 13 0 0 1 26 0C28 23.5 15 39 15 39Z" fill="${c}" stroke="#fff" stroke-width="2.5"/><text x="15" y="19.5" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${l}</text></svg>`;
/** Ikon peta digambar di kanvas lalu dipasang sebagai layer WebGL */
const icon = (w, h, draw) => { const r = 2, c = document.createElement('canvas'); c.width = w * r; c.height = h * r; const x = c.getContext('2d'); x.scale(r, r); draw(x); return { width: c.width, height: c.height, data: new Uint8Array(x.getImageData(0, 0, c.width, c.height).data.buffer) }; };
const pinImg = (col, l) => icon(32, 42, (x) => {
  const pth = new Path2D('M16 39.5C16 39.5 3 24.5 3 15.5a13 13 0 0 1 26 0C29 24.5 16 39.5 16 39.5Z');
  x.shadowColor = 'rgba(0,0,0,.35)'; x.shadowBlur = 3; x.shadowOffsetY = 1; x.fillStyle = col; x.fill(pth);
  x.shadowColor = 'transparent'; x.lineWidth = 2.5; x.strokeStyle = '#fff'; x.stroke(pth);
  x.fillStyle = '#fff'; x.font = '800 13px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(l, 16, 16);
});
const boxImg = (col, s) => icon(s + 8, s + 8, (x) => {
  const rr = s * 0.27; x.beginPath(); x.moveTo(4 + rr, 4); x.arcTo(4 + s, 4, 4 + s, 4 + s, rr); x.arcTo(4 + s, 4 + s, 4, 4 + s, rr); x.arcTo(4, 4 + s, 4, 4, rr); x.arcTo(4, 4, 4 + s, 4, rr); x.closePath(); x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 3; x.fillStyle = col; x.fill();
  x.shadowColor = 'transparent'; x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke();
});
const lhnImg = (col, s) => icon(s + 8, s + 8, (x) => {
  const c = s / 2 + 4; x.beginPath(); x.moveTo(c, 4); x.lineTo(4 + s, c); x.lineTo(c, 4 + s); x.lineTo(4, c); x.closePath();
  x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 3; x.fillStyle = col; x.fill(); x.shadowColor = 'transparent'; x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke();
});
const isLahan = (c) => c?.jenis === 'lahan';
const FAS = {
  tk: { t: 'TK', c: '#a8641c', l: 'TK/PAUD', g: 'sekolah' }, sd: { t: 'SD', c: '#8a4f12', l: 'SD', g: 'sekolah' },
  smp: { t: 'SMP', c: '#734a08', l: 'SMP', g: 'sekolah' }, sma: { t: 'SMA', c: '#5c3a06', l: 'SMA/SMK', g: 'sekolah' },
  rs: { t: 'H', c: '#d40000', l: 'Rumah sakit', g: 'kesehatan', sq: true }, pkm: { t: '+', c: '#d40000', l: 'Puskesmas', g: 'kesehatan' },
  kln: { t: '+', c: '#fff', k: '#d40000', l: 'Klinik/dokter', g: 'kesehatan' },
};
const SK_KIND = ['tk', 'sd', 'smp', 'sma'], FK_KIND = ['rs', 'pkm', 'kln'];
const fasImg = (f) => {
  const h = 20, tw = f.t.length > 2 ? 30 : f.t.length > 1 ? 24 : 20;
  return icon(tw + 4, h + 4, (x) => {
    const r = f.sq ? 4 : h / 2; x.beginPath(); x.moveTo(2 + r, 2); x.arcTo(2 + tw, 2, 2 + tw, 2 + h, r); x.arcTo(2 + tw, 2 + h, 2, 2 + h, r); x.arcTo(2, 2 + h, 2, 2, r); x.arcTo(2, 2, 2 + tw, 2, r); x.closePath();
    x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 2; x.fillStyle = f.c; x.fill(); x.shadowColor = 'transparent';
    x.lineWidth = 1.5; x.strokeStyle = f.k || '#fff'; x.stroke();
    x.fillStyle = f.k || '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `800 ${f.t === '+' ? 17 : f.t.length > 2 ? 9.5 : 11}px system-ui, sans-serif`; x.fillText(f.t, 2 + tw / 2, 2 + h / 2 + 0.5);
  });
};
function inRing(x, y, r) { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) o = !o; } return o; }
const inGeom = (g, x, y) => !!g && (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some((pl) => inRing(x, y, pl[0]) && !pl.slice(1).some((h) => inRing(x, y, h)));
const jarak = (m) => (m >= 1000 ? (m / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' km' : Math.round(m / 10) * 10 + ' m');
const unitLahan = (A, k) => (k.unitTetap ? k.unit : Math.round((k.luas * A.klbLahan * (A.efLahan / 100)) / A.luasUnitLahan / 10) * 10);
const fmtM2 = (v) => (v >= 10000 ? (v / 10000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' ha' : Math.round(v).toLocaleString('id-ID') + ' m²');
const fc = (features) => ({ type: 'FeatureCollection', features });
const pt = (lon, lat, properties) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [lon, lat] } });
/** lingkaran (poligon) berjari-jari m meter */
const circ = (lon, lat, m) => [Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * 2 * Math.PI, d = m / 1000 / 110.57; return [lon + (Math.cos(a) * d) / Math.cos((lat * Math.PI) / 180), lat + Math.sin(a) * d]; })];
const Pin = ({ c, l }) => <span className="pin" dangerouslySetInnerHTML={{ __html: pinSvg(c, l) }} />;
// nama stasiun tanpa nama sponsor (hak penamaan)
const stBase = (n) => n.replace(/\s+(Bank Syariah Indonesia|Bank Jakarta|Mastercard|BCA|BNI|BRI|Mandiri|TUKU|Astra)$/i, '');
const jenisLok = (c) => (c.berjalan ? 'Proyek berjalan · lahan BUMN' : isLahan(c) ? `Bangunan baru · ${c.kurasi ? 'lahan ' + c.kep : 'lahan kosong'}` : `Alih fungsi gedung · ${c.kep === 'pemerintah' ? 'aset pemerintah' : 'gedung swasta'}`);
const P0 = { kantor: null, pasangan: null, adaP: false, status: 'menikah', anak: [], inc: 12.5, punya: 'belum', bpjs: 'ya', ktpDki: 'tidak', hunian: 'sewa', sewa: 3.5, tempuh: 55, moda: 'motor', tipe: null, kpr: null, tenor: null, maxMenit: 30, jenis: 'semua', pick: null, ping: null };
const F0 = { minat: 0, pasokan: '', paham: '', prioritas: '', maks: '', pesan: '', khawatir: [], khLain: '', kom: '', nama: '', hp: '' };
const R0 = { k1: false, k2: false, k3: false, perusahaan: '', email: '' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const pinOff = () => {
  if (innerWidth > 760) return [227, 0];
  const mp = document.querySelector('.stage>.map'), pc = document.querySelector('.pcard'), pt = document.querySelector('.ptop');
  if (!mp || !pc) return [0, 0];
  const r = mp.getBoundingClientRect(), top = (pt ? pt.getBoundingClientRect().bottom : r.top) - r.top, bot = pc.getBoundingClientRect().top - r.top;
  return [0, Math.round(top + (bot - top) * 0.42 - r.height / 2 + 24)];
};
const SUB1 = ['Kelayakan', 'Kondisi sekarang', 'Keluarga'];

/* ---------------- data ---------------- */
function useData() {
  const [d, setD] = useState(null);
  const [cfg, setCfg] = useState(null);
  useEffect(() => {
    const get = (f) => fetch('/data/' + f).then((r) => r.json());
    Promise.all([get('kandidat.json'), get('stasiun.json'), get('kecamatan.geojson'), get('kota.geojson'), get('mask.geojson'), get('lahan.geojson').catch(() => null)])
      .then(([kand, st, kec, kota, mask, lahan]) => setD({ kand, st, kec, kota, mask, lahan }));
    fetch('/api/config').then((r) => r.json()).catch(() => ({ sumber: 'bawaan' })).then(setCfg);
  }, []);
  return useMemo(() => {
    if (!d) return null;
    const c = cfg || {};
    const A = { ...A0, ...(c.asumsi || {}) };
    const useSheet = c.kandidat && Object.keys(c.kandidat).length > 0;
    const all = d.kand.map((k) => {
      const s = useSheet ? c.kandidat[k.id] : null;
      const tampil = useSheet && (s || !isLahan(k)) ? !!s?.tampil : k.tampil;
      return { ...k, nama: (s && s.nama) || k.nama, catatan: s?.catatan || '', tampil, unit: isLahan(k) ? unitLahan(A, k) : k.unit };
    });
    return { ...d, A, all, cand: all.filter((k) => k.tampil), sumber: c.sumber };
  }, [d, cfg]);
}
let lazy = {};
const loadLazy = (f) => (lazy[f] ||= fetch('/data/' + f).then((r) => r.json()));

/* ---------------- search ---------------- */
const KOTA_RE = /Jakarta (Pusat|Utara|Barat|Selatan|Timur)|Kepulauan Seribu|Tangerang Selatan|Tangerang|Bogor|Depok|Bekasi/i;
const JENIS = { office: 'Kantor', company: 'Kantor', government: 'Kantor pemerintah', bank: 'Bank', mall: 'Mal', hospital: 'Rumah sakit', university: 'Kampus', college: 'Kampus', school: 'Sekolah', station: 'Stasiun', hotel: 'Hotel', commercial: 'Kawasan komersial', apartments: 'Apartemen', residential: 'Permukiman', primary: 'Jalan', secondary: 'Jalan', tertiary: 'Jalan', residential_road: 'Jalan' };
const GENERIK = /^(kantor|gedung|toko|warung|parkir(an)?|rumah|bangunan|gudang|pos|ruko|office|building)$/i;
const noRumah = (h) => (h ? (/^\d/.test(h) ? ' No. ' : ' ') + h : '');
const jalan = (t) => (t || '').replace(/^Jalan\s+/i, 'Jl. ').replace(/^Gang\s+/i, 'Gg. ');
function alamat(q, kec, lon, lat, tanpaJalan) {
  const k = kec?.find((f) => inGeom(f.geometry, lon, lat))?.properties;
  const jl = !tanpaJalan && q?.street ? jalan(q.street) + noRumah(q.housenumber) : '';
  const kc = k?.nama || q?.district || '';
  const kel = q?.locality && !/^R[TW]\b/i.test(q.locality) && q.locality !== kc ? q.locality : '';
  const kota = k?.kota || [q?.city, q?.county].filter(Boolean).join(', ').match(KOTA_RE)?.[0] || '';
  return [jl, kel, kc && 'Kec. ' + kc, kota && kota + (q?.postcode ? ' ' + q.postcode : '')].filter(Boolean).join(', ');
}
const revCache = new Map();
const reverse = (lon, lat) => {
  const key = lon.toFixed(5) + ',' + lat.toFixed(5);
  if (!revCache.has(key)) revCache.set(key, fetch(`https://photon.komoot.io/reverse?lon=${lon}&lat=${lat}&limit=1`).then((r) => r.json()).then((j) => j.features?.[0]?.properties || null).catch(() => null));
  return revCache.get(key);
};
function Search({ value, onPick, label, color, letter, onMapPick, bare }) {
  const [q, setQ] = useState(''); const [res, setRes] = useState([]); const [hl, setHl] = useState(0); const t = useRef();
  useEffect(() => {
    clearTimeout(t.current);
    const s = q.trim().toLowerCase(); if (s.length < 2) { setRes([]); return; }
    const masih = () => q.trim().toLowerCase() === s;
    t.current = setTimeout(async () => {
      const toks = s.split(/\s+/);
      const [tp, kg] = await Promise.all([loadLazy('tempat.json'), loadLazy('kecamatan.geojson').catch(() => null)]);
      const kec = kg?.features;
      const loc = tp.filter((x) => { const n = x[0].toLowerCase(); return toks.every((k) => n.includes(k)); })
        .sort((a, b) => (a[0].toLowerCase().startsWith(s) ? 0 : 1) - (b[0].toLowerCase().startsWith(s) ? 0 : 1) || a[0].length - b[0].length)
        .slice(0, 5).map((x) => ({ n: x[0], cat: x[1] === 'Tempat' ? '' : x[1], lon: x[2], lat: x[3], a: alamat(null, kec, x[2], x[3]), lokal: true }));
      setRes(loc); setHl(0);
      let on = [];
      try {
        const r = await fetch(`https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&limit=8&lat=-6.22&lon=106.83&bbox=106.6,-6.45,107.05,-6.05`);
        const j = await r.json();
        for (const f of j.features) {
          const p = f.properties, [lon, lat] = f.geometry.coordinates, gen = !p.name || (GENERIK.test(p.name.trim()) && p.street);
          const n = gen ? jalan(p.street) + (p.street ? noRumah(p.housenumber) : '') : p.name;
          if (!n) continue;
          const x = { n, cat: JENIS[p.osm_value] || (p.osm_key === 'highway' ? 'Jalan' : '') || (gen && p.name) || '', lon, lat, a: alamat(p, kec, lon, lat, gen) };
          const twin = loc.find((l) => l.n.toLowerCase() === n.toLowerCase() && hav(l.lon, l.lat, lon, lat) < 0.3);
          if (twin) { twin.a = x.a; twin.lokal = false; } else if (!on.some((o) => o.n === x.n && o.a === x.a)) on.push(x);
        }
      } catch {}
      if (!masih()) return;
      setRes([...loc, ...on].slice(0, 9));
      await Promise.all(loc.filter((l) => l.lokal).slice(0, 3).map(async (l) => {
        const p = await reverse(l.lon, l.lat);
        if (p?.street) l.a = alamat({ street: p.street, housenumber: p.housenumber, postcode: p.postcode, district: p.district, city: p.city }, kec, l.lon, l.lat);
      }));
      if (masih()) setRes((cur) => cur.map((x) => ({ ...x })));
    }, 280);
  }, [q]);
  const pick = (x) => { document.activeElement?.blur?.(); onPick({ n: x.n, a: x.a, lon: x.lon, lat: x.lat }); setQ(''); setRes([]); };
  return (
    <div className="f">
      {!bare && <span className="lab">{label}</span>}
      <div className="srch">
        <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><circle cx="8.5" cy="8.5" r="6.5" fill="none" stroke="#121418" strokeWidth="2.4" /><path d="M13.5 13.5 19 19" stroke="#121418" strokeWidth="2.4" strokeLinecap="round" /></svg>
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari gedung, kawasan, atau jalan" aria-label={label} autoComplete="off"
          onKeyDown={(e) => { if (e.key === 'ArrowDown') { e.preventDefault(); setHl((h) => Math.min(h + 1, res.length - 1)); } else if (e.key === 'ArrowUp') { e.preventDefault(); setHl((h) => Math.max(h - 1, 0)); } else if (e.key === 'Enter' && res[hl]) { e.preventDefault(); pick(res[hl]); } else if (e.key === 'Escape') setRes([]); }} />
        {res.length > 0 && <div className="sug" role="listbox">{res.map((x, i) => <button key={i} className={i === hl ? 'hl' : ''} onMouseDown={(e) => { e.preventDefault(); pick(x); }}>
          <svg className="sug-pin" width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2a7 7 0 0 0-7 7c0 5 7 13 7 13s7-8 7-13a7 7 0 0 0-7-7Zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5Z" fill="currentColor" /></svg>
          <span><b>{x.n}</b>{x.cat && <em className="sug-cat">{x.cat}</em>}<small>{x.a || 'Alamat tidak tersedia'}</small></span></button>)}</div>}
      </div>
      {!bare && <div className="row" style={{ marginTop: 6 }}>
        <button className="btn ghost sm" onClick={onMapPick}>Pilih di peta</button>
        {value && <div className="sel-loc"><Pin c={color} l={letter} /><span>{value.n}{value.a && <small className="sel-a">{value.a}</small>}</span></div>}
      </div>}
    </div>
  );
}

const Uang = ({ id, label, value, onChange, unit = '/bln', hint, err, req, ph = 'isi nominal' }) => (
  <div className={'fld' + (err ? ' bad' : '')}><label className="lab" htmlFor={id}>{label}</label>
    <div className="unit rp"><b>Rp</b><input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder={ph}
      value={value === '' || value == null ? '' : Math.round(value * 1e6).toLocaleString('id-ID')}
      aria-required={req || undefined} aria-invalid={err || undefined}
      onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 10); onChange(d ? +d / 1e6 : ''); }} /><span>{unit}</span></div>{hint && <p className="note">{hint}</p>}</div>
);
const Num = ({ id, label, value, onChange, unit, max = 999, hint, err, req, ph = '' }) => (
  <div className={'fld' + (err ? ' bad' : '')}><label className="lab" htmlFor={id}>{label}</label>
    <div className="unit"><input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder={ph} value={value === '' || value == null ? '' : value}
      aria-required={req || undefined} aria-invalid={err || undefined}
      onChange={(e) => { const d = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, String(max).length); onChange(d === '' ? '' : Math.min(max, +d)); }} />{unit && <span>{unit}</span>}</div>{hint && <p className="note">{hint}</p>}</div>
);
const Seg = ({ label, items, value, onPick, hint }) => (
  <div className="f"><span className="lab">{label}</span><div className="seg sm">{items.map(([v, l]) => <button key={v} type="button" aria-pressed={value === v} onClick={() => onPick(v)}>{l}</button>)}</div>{hint && <p className="note">{hint}</p>}</div>
);

/* ---------------- kuesioner ---------------- */
const Tanya = ({ n, t, hint, opsional, done, children }) => (
  <fieldset className={'q' + (done ? ' done' : '')}><legend><i aria-hidden="true">{done ? '✓' : n}</i><span>{t}{opsional ? <em> (opsional)</em> : ' *'}{hint && <small>{hint}</small>}</span></legend>{children}</fieldset>
);
const Pilih = ({ items, value, onPick, multi }) => (
  <div className={'opsi' + (multi ? ' multi' : '')} role={multi ? 'group' : 'radiogroup'}>{items.map(([v, l, d]) => { const on = multi ? value.includes(v) : value === v; return (
    <button key={v} type="button" role={multi ? 'checkbox' : 'radio'} aria-checked={on} onClick={() => onPick(v)}><i aria-hidden="true" /><span>{l}{d && <small>{d}</small>}</span></button>); })}</div>
);
const LIKERT = ['Tidak mau', 'Kurang mau', 'Ragu-ragu', 'Mau', 'Sangat mau'];
const BIAYA = [['<2', '< Rp 2 jt'], ['2-3', 'Rp 2–3 jt'], ['3-4', 'Rp 3–4 jt'], ['4-5', 'Rp 4–5 jt'], ['>5', '> Rp 5 jt']];

/* ---------------- popup ---------------- */
function Modal({ title, onClose, children }) {
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [onClose]);
  return createPortal(
    <div className="modal" role="dialog" aria-modal="true" aria-label={title} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mbox"><div className="mhead"><h3>{title}</h3><button className="x" onClick={onClose} aria-label="Tutup">×</button></div><div className="mbody">{children}</div></div>
    </div>, document.body);
}
function Info({ title, children }) {
  const [o, setO] = useState(false);
  return <><button type="button" className="qi" onClick={() => setO(true)} aria-label={'Penjelasan: ' + title}>?</button>{o && <Modal title={title} onClose={() => setO(false)}>{children}</Modal>}</>;
}
const Head = ({ t, info, children, noInfo }) => <div className="hrow"><h2>{t}</h2>{!noInfo && <Info title={info}>{children}</Info>}</div>;

/** Grafik kecil: cicilan tetap HUNIKITA vs KPR biasa (bunga tetap awal lalu mengambang) */
function GrafikCicilan({ tetap, awal, naik, naikMaks, thFix, n }) {
  const W = 300, H = 120, L = 34, B = 20, top = Math.max(tetap, naikMaks) * 1.12, x = (t) => L + ((W - L - 6) * t) / n, y = (v) => H - B - ((H - B - 8) * v) / top;
  const tk = [0, thFix, Math.round(n / 2), n].filter((v, i, a) => a.indexOf(v) === i);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="gcic" role="img" aria-label={`Cicilan tetap ${rp(tetap)} sepanjang ${n} tahun; KPR biasa ${rp(awal)} lalu ${rp(naik)}–${rp(naikMaks)} setelah tahun ke-${thFix}`}>
      <line x1={L} x2={W - 6} y1={H - B} y2={H - B} stroke="#c9d0da" />
      {tk.map((t) => <text key={t} x={x(t)} y={H - 6} fontSize="9" textAnchor={t === n ? 'end' : 'middle'} fill="#5b6270">{t ? 'th ' + t : '0'}</text>)}
      <polygon points={`${x(thFix)},${y(naik)} ${x(n)},${y(naik)} ${x(n)},${y(naikMaks)} ${x(thFix)},${y(naikMaks)}`} fill="#e6261f" opacity=".14" />
      <polyline points={`${x(0)},${y(awal)} ${x(thFix)},${y(awal)} ${x(thFix)},${y(naik)} ${x(n)},${y(naik)}`} fill="none" stroke="#e6261f" strokeWidth="2.2" strokeDasharray="4 3" />
      <line x1={x(0)} x2={x(n)} y1={y(tetap)} y2={y(tetap)} stroke="#0b7a7d" strokeWidth="3" />
      <text x={L - 4} y={y(tetap) + 3} fontSize="9" textAnchor="end" fill="#0b7a7d" fontWeight="700">{(tetap / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</text>
      <text x={L - 4} y={y(naikMaks) + 3} fontSize="9" textAnchor="end" fill="#e6261f" fontWeight="700">{(naikMaks / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })}</text>
      <text x={W - 8} y={8} fontSize="9" textAnchor="end" fill="#5b6270">Rp jt/bln</text>
    </svg>
  );
}

/* ---------------- main ---------------- */
export default function App() {
  const D = useData();
  const [p, setP] = useState(() => { const s = store.get('hk-profil2'); return s ? { ...P0, ...s, anak: (s.anak || []).map(normAnak), pick: null } : P0; });
  const [step, setStep] = useState(1); const [maxStep, setMaxStep] = useState(1);
  const [picking, setPicking] = useState(null);
  const [isMob, setIsMob] = useState(false); const [view3, setView3] = useState('peta'); const [view4, setView4] = useState('ringkas'); const [fasData, setFasData] = useState(null); const northEl = useRef(); const [sub, setSub] = useState(0); const [cek, setCek] = useState(false); const [pk, setPk] = useState(null);
  const trackEl = useRef(); const trackT = useRef(); const skipRev = useRef(null); const revT = useRef(); const onPickMove = useRef(); const pickIdRef = useRef(null); const pkRef = useRef(null);
  useEffect(() => { const q = matchMedia('(max-width:760px)'); const f = () => setIsMob(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  const mode = picking ? 'pick' : !isMob ? 'desk' : step === 1 ? 'form' : step === 2 ? 'pick' : step === 3 ? (view3 === 'peta' ? 'map' : 'form') : step === 4 ? (view4 === 'peta' ? 'explore' : 'sheet') : 'form';
  const [sec4, setSec4] = useState(null);
  const [py, setPy] = useState(0); const pyRef = useRef(0);
  const [legend, setLegend] = useState(false);
  const [lay, setLay] = useState(LAY0);
  const [fbOpen, setFbOpen] = useState(false);
  const [f, setF] = useState(F0);
  const [reg, setReg] = useState(R0);
  const [aju, setAju] = useState({ s: '', ref: '', msg: '' });
  const [fb, setFb] = useState({ s: '', msg: '' });
  const [sesi, setSesi] = useState(uid);
  const up = (o) => setP((x) => ({ ...x, ...o }));
  const stageEl = useRef(); const mapEl = useRef(); const map = useRef(); const ready = useRef(false); const pickRef = useRef(null); const stepRef = useRef(1); const bodyEl = useRef();
  pickRef.current = picking; stepRef.current = step; pickIdRef.current = p.pick; pkRef.current = pk;

  useEffect(() => { store.set('hk-profil2', { ...p, pick: null }); }, [p]);

  const A = D?.A || A0;
  const kl = kelayakan(A, p);
  const kurangSewa = p.hunian !== 'milik' && (p.sewa === '' || p.sewa == null), kurangTempuh = !(p.tempuh > 0);
  const profilOk = !kurangSewa && !kurangTempuh;
  // lokasi HUNIKITA: kandidat ≤ jalanMaks dari stasiun, diurutkan menurut waktu ke kantor (transum)
  const lokAll = useMemo(() => (D && p.kantor ? D.cand.filter((c) => c.st?.[0] && c.st[0][2] <= A.jalanMaks).map((c) => nilaiLokasi(A, p, c)).sort((x, y) => x.tMax - y.tMax) : []), [D, A, p.kantor, p.pasangan, p.adaP]);
  const label = useMemo(() => {
    const m = new Map(), n = {};
    for (const r of lokAll) { if (r.c.berjalan) { m.set(r.c.id, r.c.nama); continue; } const b = 'HuniKita ' + stBase(r.st[0]); n[b] = (n[b] || 0) + 1; m.set(r.c.id, n[b] > 1 ? `${b} ${n[b]}` : b); }
    return m;
  }, [lokAll]);
  const nm = (r) => label.get(r.c.id) || r.c.nama;
  const lok = lokAll.filter((r) => r.tMax <= p.maxMenit && (p.jenis === 'semua' || (p.jenis === 'lahan') === isLahan(r.c)));
  const sel = lokAll.find((r) => r.c.id === p.pick);
  const stIdx = useMemo(() => Object.fromEntries((D?.st || []).map((s) => [s[0], { lon: s[2], lat: s[3] }])), [D]);
  const geser = (d) => { const ids = lok.map((r) => r.c.id); if (!ids.length) return; const i = ids.indexOf(p.pick); up({ pick: ids[(i + d + ids.length) % ids.length] }); };
  // simulasi
  const tipe = p.tipe || tipeAuto(p);
  const opsi = opsiKpr(A, p, kl.tier);
  const kpr = opsi.find((o) => o.k === p.kpr && o.ok) || opsi.find((o) => o.ok) || opsi[opsi.length - 1];
  const tenor = Math.min(p.tenor || kpr.tenorMaks, kpr.tenorMaks);
  const sim = simulasi(A, p, tipe, sel?.c.kota || 'Selatan', kpr, tenor, kl.dpBantu);
  const flt = bandingMengambang(A, sim.pokok, sim.tenor);
  const inc = p.inc * 1e6, pct = (sim.cicilan / inc) * 100;
  // fasilitas di sekitar lokasi terpilih (sekolah ≤1 km, kesehatan ≤2 km)
  useEffect(() => { if (step >= 3 && !fasData) Promise.all([loadLazy('sekolah.json'), loadLazy('faskes.json')]).then(([sc, fk]) => setFasData({ sc, fk })); }, [step, fasData]);
  const fas = useMemo(() => {
    if (!fasData || step < 3 || step > 4 || !sel) return [];
    const c = sel.c, d = (x, y) => hav(c.lon, c.lat, x, y);
    return [
      ...fasData.sc.filter((q) => q[2] < 4 && d(q[0], q[1]) <= 1).map((q) => ({ k: SK_KIND[q[2]], lon: q[0], lat: q[1], n: `${q[3]} — ${FAS[SK_KIND[q[2]]].l} · ${jarak(d(q[0], q[1]) * 1000)}`, pr: 2 })),
      ...fasData.fk.filter((q) => q[2] < 3 && d(q[0], q[1]) <= 2).map((q) => ({ k: FK_KIND[q[2]], lon: q[0], lat: q[1], n: `${q[3]} — ${FAS[FK_KIND[q[2]]].l} · ${jarak(d(q[0], q[1]) * 1000)}`, pr: q[2] === 2 ? 3 : 1 })),
    ];
  }, [fasData, step, sel]);
  const fasN = useMemo(() => { const n = {}; fas.forEach((x) => { n[x.k] = (n[x.k] || 0) + 1; }); return n; }, [fas]);

  /* ---------- map init ---------- */
  const [tick, setTick] = useState(0);
  useEffect(() => {
    if (!D || map.current) return;
    const m = new maplibregl.Map({ container: mapEl.current, style: STYLE, center: [106.83, -6.24], zoom: 10.5, minZoom: 8.5, maxZoom: 17, maxBounds: [[106.1, -6.95], [107.45, -5.8]], attributionControl: { compact: true } });
    map.current = m;
    m.addControl(new maplibregl.NavigationControl({ showCompass: true, visualizePitch: false }), 'top-right');
    m.on('rotate', () => { if (northEl.current) northEl.current.style.setProperty('--b', -m.getBearing() + 'deg'); });
    const ro = new ResizeObserver(() => m.resize()); ro.observe(mapEl.current);
    let loaded = false;
    const fb = setTimeout(() => { if (!loaded) m.setStyle(BLANK); }, 7000);
    const addLayers = () => {
      loaded = true; clearTimeout(fb);
      const hasGlyph = !!m.getStyle().glyphs;
      const empty = fc([]);
      m.addSource('mask', { type: 'geojson', data: D.mask });
      m.addLayer({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#f4f6f9', 'fill-opacity': 0.72 } });
      m.addSource('kota', { type: 'geojson', data: D.kota });
      m.addSource('kec', { type: 'geojson', data: D.kec });
      m.addLayer({ id: 'kec-line', type: 'line', source: 'kec', paint: { 'line-color': '#8b95a5', 'line-width': 0.7, 'line-dasharray': [2, 2] } });
      m.addLayer({ id: 'kota-line', type: 'line', source: 'kota', paint: { 'line-color': '#121418', 'line-width': 1.6, 'line-opacity': 0.55 } });
      m.addSource('st', { type: 'geojson', data: fc(D.st.map((s) => pt(s[2], s[3], { n: s[0], m: s[1] }))) });
      for (const id of ['halte', 'fac', 'route', 'ring', 'ged', 'pins']) m.addSource(id, { type: 'geojson', data: empty });
      m.addSource('lahan', { type: 'geojson', data: D.lahan || empty });
      m.addLayer({ id: 'ring-fill', type: 'fill', source: 'ring', paint: { 'fill-color': '#0b7a7d', 'fill-opacity': ['case', ['get', 'on'], 0.13, 0.06] } });
      m.addLayer({ id: 'ring', type: 'line', source: 'ring', paint: { 'line-color': '#0b7a7d', 'line-width': ['case', ['get', 'on'], 1.8, 1], 'line-opacity': 0.7, 'line-dasharray': [3, 2] } });
      m.addLayer({ id: 'lahan-fill', type: 'fill', source: 'lahan', filter: ['in', ['get', 'id'], ['literal', []]], paint: { 'fill-color': '#4cb848', 'fill-opacity': ['case', ['==', ['get', 'id'], ''], 0.45, 0.25] } });
      m.addLayer({ id: 'lahan-line', type: 'line', source: 'lahan', filter: ['in', ['get', 'id'], ['literal', []]], paint: { 'line-color': '#2e8a2b', 'line-width': 1.5 } });
      m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 3, 'line-dasharray': [2, 1.5] } });
      m.addLayer({ id: 'halte', type: 'circle', source: 'halte', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 15, 4], 'circle-color': '#5b6270', 'circle-opacity': 0.7 } });
      for (const [k, x] of Object.entries(FAS)) m.addImage('fas-' + k, fasImg(x), { pixelRatio: 2 });
      m.addLayer({ id: 'fac', type: 'symbol', source: 'fac', layout: { 'icon-image': ['concat', 'fas-', ['get', 'k']], 'icon-padding': 1, 'symbol-sort-key': ['get', 'pr'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 15, 1.05] } });
      m.addLayer({ id: 'st', type: 'circle', source: 'st', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 2.5, 15, 7], 'circle-color': ['match', ['get', 'm'], 'MRT', MODA_COL.MRT, 'LRT', MODA_COL.LRT, MODA_COL.KRL], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
      if (hasGlyph) {
        m.addLayer({ id: 'st-lab', type: 'symbol', source: 'st', minzoom: 12.5, layout: { 'text-field': ['get', 'n'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': '#121418', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });
        m.addLayer({ id: 'kec-lab', type: 'symbol', source: 'kec', minzoom: 11.3, layout: { 'text-field': ['get', 'nama'], 'text-size': 11, 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': '#5b6270', 'text-halo-color': '#fff', 'text-halo-width': 1.2 } });
      }
      m.addImage('pin-K', pinImg('#0e5a88', 'K'), { pixelRatio: 2 }); m.addImage('pin-P', pinImg('#c48a00', 'P'), { pixelRatio: 2 });
      m.addImage('ged', boxImg('#121418', 20), { pixelRatio: 2 }); m.addImage('ged-sel', boxImg('#0b7a7d', 28), { pixelRatio: 2 });
      m.addImage('lhn', lhnImg('#3d9a39', 22), { pixelRatio: 2 }); m.addImage('lhn-sel', lhnImg('#0b7a7d', 30), { pixelRatio: 2 });
      m.addLayer({ id: 'ged', type: 'symbol', source: 'ged', layout: { 'icon-image': ['case', ['get', 'l'], ['case', ['get', 'sel'], 'lhn-sel', 'lhn'], ['case', ['get', 'sel'], 'ged-sel', 'ged']], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-sort-key': ['case', ['get', 'sel'], 1, 0] } });
      m.addLayer({ id: 'pins', type: 'symbol', source: 'pins', layout: { 'icon-image': ['get', 'img'], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
      m.on('click', 'ged', (e) => { const id = e.features[0]?.properties.id; if (id && !pickRef.current) setP((x) => ({ ...x, pick: id })); });
      const pop = new maplibregl.Popup({ closeButton: false, offset: 10 });
      const lab = (pr) => (pr.m ? `Stasiun ${pr.n} (${pr.m})` : pr.h ? 'Halte ' + pr.n : pr.n);
      for (const id of ['st', 'fac', 'ged', 'halte']) {
        m.on('mouseenter', id, (e) => { m.getCanvas().style.cursor = 'pointer'; if (!mobile()) pop.setLngLat(e.lngLat).setText(lab(e.features[0].properties)).addTo(m); });
        m.on('mouseleave', id, () => { m.getCanvas().style.cursor = ''; if (!mobile()) pop.remove(); });
      }
      const tap = new maplibregl.Popup({ closeButton: false, offset: 12, maxWidth: '240px' });
      for (const id of ['st', 'fac', 'halte']) m.on('click', id, (e) => { if (mobile() && !pickRef.current) tap.setLngLat(e.features[0].geometry.coordinates).setText(lab(e.features[0].properties)).addTo(m); });
      mapEl.current?.querySelector('.maplibregl-ctrl-attrib')?.classList.remove('maplibregl-compact-show');
      ready.current = true; setTick((t) => t + 1);
    };
    m.on('style.load', addLayers);
    m.on('error', (e) => { if (!loaded && /style|fetch|Failed/i.test(String(e?.error?.message || ''))) { clearTimeout(fb); m.setStyle(BLANK); } });
    m.on('click', (e) => { if (pickRef.current) m.easeTo({ center: e.lngLat, offset: pinOff(), duration: 400 }); });
    let liftT;
    m.on('move', () => { if (!pickRef.current) return; const st = stageEl.current; st?.classList.add('moving'); clearTimeout(liftT); liftT = setTimeout(() => st?.classList.remove('moving'), 160); });
    m.on('moveend', () => { if (pickRef.current) onPickMove.current?.(); });
    return () => { clearTimeout(fb); ro.disconnect(); };
  }, [D]);

  /* ---------- map sync ---------- */
  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    m.getSource('pins')?.setData(fc([['kantor', 'K'], ['pasangan', 'P']].filter(([k]) => p[k] && (k === 'kantor' || p.adaP) && picking !== k).map(([k, l]) => pt(p[k].lon, p[k].lat, { img: 'pin-' + l, n: p[k].n }))));
    // lokasi HUNIKITA (langkah ≥3): daftar yang lolos filter + lokasi terpilih
    const list = step >= 3 ? (sel && !lok.includes(sel) ? [...lok, sel] : lok) : [];
    const vis = list.filter((r) => (isLahan(r.c) ? lay.lahan : lay.gedung) || r === sel);
    m.getSource('ged')?.setData(fc(vis.map((r) => pt(r.c.lon, r.c.lat, { id: r.c.id, sel: r.c.id === p.pick, l: isLahan(r.c), n: `${nm(r)} — ${r.c.nama}` }))));
    const lids = vis.filter((r) => isLahan(r.c)).map((r) => r.c.id);
    for (const id of ['lahan-fill', 'lahan-line']) m.setFilter(id, ['in', ['get', 'id'], ['literal', lids]]);
    m.setPaintProperty('lahan-fill', 'fill-opacity', ['case', ['==', ['get', 'id'], p.pick || ''], 0.45, 0.25]);
    // radius jalan kaki di sekitar stasiun lokasi
    const sts = new Map(); if (lay.radius) for (const r of list.slice(0, 60)) { const s = stIdx[r.st[0]]; if (s && !sts.has(r.st[0])) sts.set(r.st[0], { ...s, on: r === sel }); else if (s && r === sel) sts.get(r.st[0]).on = true; }
    m.getSource('ring')?.setData(fc([...sts.values()].map((s) => ({ type: 'Feature', properties: { on: !!s.on }, geometry: { type: 'Polygon', coordinates: circ(s.lon, s.lat, A.jalanMaks) } }))));
    // rute lokasi → kantor
    const feats = [], line = (a, b, c) => feats.push({ type: 'Feature', properties: { c }, geometry: { type: 'LineString', coordinates: [[a.lon, a.lat], [b.lon, b.lat]] } });
    if (step >= 3 && sel && p.kantor) { line(sel.c, p.kantor, '#0e5a88'); if (p.adaP && p.pasangan) line(sel.c, p.pasangan, '#c48a00'); }
    if (step === 4 && p.ping && p.kantor) { const s = stIdx[PINGGIRAN.find((x) => x.id === p.ping)?.stasiun]; if (s) line(s, p.kantor, '#8b95a5'); }
    m.getSource('route')?.setData(fc(feats));
    m.getSource('fac')?.setData(fc(fas.filter((x) => lay[FAS[x.k].g]).map((x) => pt(x.lon, x.lat, { k: x.k, n: x.n, pr: x.pr }))));
  }, [D, p, step, lokAll, tick, lay.gedung, lay.lahan, lay.sekolah, lay.kesehatan, lay.radius, fas, picking]);

  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    const on = ['MRT', 'LRT'].filter((k) => lay[k]).map((k) => ['==', ['get', 'm'], k]);
    if (lay.KRL) on.push(['!', ['in', ['get', 'm'], ['literal', ['MRT', 'LRT']]]]);
    const flt = on.length ? ['any', ...on] : ['==', ['get', 'm'], '-'];
    for (const id of ['st', 'st-lab']) if (m.getLayer(id)) m.setFilter(id, flt);
    if (lay.halte) loadLazy('halte.json').then((h) => m.getSource('halte')?.setData(fc(h.map((x) => pt(x[0], x[1], { n: x[2], h: 1 })))));
    else m.getSource('halte')?.setData(fc([]));
  }, [lay, tick]);

  // kamera
  const mobile = () => innerWidth <= 760;
  const padding = () => {
    if (!mobile()) return { top: 60, bottom: 60, left: 480, right: 60 };
    if (mode === 'map') return { top: 70, bottom: (document.querySelector('.carousel')?.offsetHeight || 190) + 12, left: 30, right: 30 };
    if (mode === 'explore') return { top: 70, bottom: (document.querySelector('.xcard')?.offsetHeight || 170) + 16, left: 24, right: 24 };
    if (mode === 'sheet') return { top: 40, bottom: Math.min((document.querySelector('.panel')?.offsetHeight || 300) + 12, (stageEl.current?.clientHeight || innerHeight) - 120), left: 30, right: 30 };
    return { top: 30, bottom: 30, left: 30, right: 30 };
  };
  useEffect(() => {
    const m = map.current; if (!m || !ready.current || picking) return;
    const tm = setTimeout(() => { m.resize(); const pad = padding(); const zero = () => m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      if (step >= 3 && sel) {
        if (mode === 'explore') { const dx = 1 / 110.57 / Math.cos((sel.c.lat * Math.PI) / 180), dy = 1 / 110.57; zero(); m.fitBounds([[sel.c.lon - dx, sel.c.lat - dy], [sel.c.lon + dx, sel.c.lat + dy]], { padding: pad, duration: 800 }); return; }
        m.flyTo({ center: [sel.c.lon, sel.c.lat], zoom: step === 3 ? 14 : 14.4, padding: pad, duration: 900 }); return;
      }
      const pts = [];
      if (step === 3) lok.slice(0, 8).forEach((r) => pts.push([r.c.lon, r.c.lat]));
      if (p.kantor) pts.push([p.kantor.lon, p.kantor.lat]); if (p.adaP && p.pasangan) pts.push([p.pasangan.lon, p.pasangan.lat]);
      if (!pts.length) { zero(); m.fitBounds([[106.69, -6.37], [106.98, -6.09]], { padding: pad, duration: 0 }); }
      else if (pts.length === 1) m.flyTo({ center: pts[0], zoom: 13, padding: pad, duration: 800 });
      else { zero(); const b = pts.reduce((bb, q) => bb.extend(q), new maplibregl.LngLatBounds(pts[0], pts[0])); m.fitBounds(b, { padding: pad, maxZoom: 14, duration: 800 }); }
    }, 80);
    return () => clearTimeout(tm);
  }, [step, p.pick, p.kantor, p.pasangan, p.adaP, tick, p.maxMenit, p.jenis, mode, picking]);

  /* ---------- navigasi ---------- */
  const go = useCallback((n, sb = 0) => { setStep(n); setSub(sb); setSec4(null); setView4('ringkas'); setMaxStep((m) => Math.max(m, n)); setPicking(null); bodyEl.current?.scrollTo(0, 0); }, []);
  useEffect(() => { bodyEl.current?.scrollTo(0, 0); }, [sub]);
  // langkah 3: lokasi terdekat langsung terpilih agar peta menampilkannya
  useEffect(() => { if (step === 3 && lok[0] && !lok.some((r) => r.c.id === p.pick)) up({ pick: lok[0].c.id }); }, [step, lok[0]?.c.id, p.maxMenit, p.jenis]);

  /* ---------- pemilih lokasi kantor (pin tetap di tengah) ---------- */
  const pickCenter = () => { const m = map.current, c = m.getContainer(), o = pinOff(); return m.unproject([c.clientWidth / 2 + o[0], c.clientHeight / 2 + o[1]]); };
  onPickMove.current = () => {
    if (!map.current) return;
    const ll = pickCenter(), named = skipRev.current; skipRev.current = null;
    if (named) { setPk({ lon: ll.lng, lat: ll.lat, n: named.n, a: named.a || alamat(null, D?.kec?.features, ll.lng, ll.lat) }); return; }
    setPk({ lon: ll.lng, lat: ll.lat, n: '', busy: true });
    clearTimeout(revT.current);
    revT.current = setTimeout(async () => {
      const kec = D?.kec?.features;
      let n = 'Titik di peta', a = [alamat(null, kec, ll.lng, ll.lat), `${ll.lat.toFixed(5)}, ${ll.lng.toFixed(5)}`].filter(Boolean).join(' · ');
      try {
        const j = await (await fetch(`https://photon.komoot.io/reverse?lon=${ll.lng.toFixed(6)}&lat=${ll.lat.toFixed(6)}&limit=1`)).json();
        const q = j.features?.[0]?.properties;
        if (q?.name && !(GENERIK.test(q.name.trim()) && q.street)) { n = q.name; a = alamat(q, kec, ll.lng, ll.lat); }
        else if (q?.street) { n = jalan(q.street) + noRumah(q.housenumber); a = alamat(q, kec, ll.lng, ll.lat, true); }
      } catch {}
      setPk((x) => (x && x.lon === ll.lng && x.lat === ll.lat ? { ...x, n, a, busy: false } : x));
    }, 350);
  };
  const startPick = (who, at) => {
    setPicking(who); setPk(null);
    const own = p[who], o = own || at || p.kantor;
    const run = () => {
      const m = map.current; if (!m || !ready.current) { setTimeout(run, 200); return; }
      m.resize(); m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 });
      skipRev.current = own?.n ? { n: own.n, a: own.a } : null;
      m.easeTo({ center: o ? [o.lon, o.lat] : [106.815, -6.232], zoom: o ? 16 : 13.5, offset: pinOff(), duration: 0 });
      setTimeout(() => onPickMove.current?.(), 30);
    };
    setTimeout(run, 60);
  };
  const flyPick = (v) => { skipRev.current = { n: v.n, a: v.a }; map.current?.easeTo({ center: [v.lon, v.lat], zoom: 16, offset: pinOff(), duration: 700 }); };
  const confirmPick = () => {
    if (!pk || pk.busy) return; const who = picking;
    up({ [who]: { n: pk.n, a: pk.a || '', lon: pk.lon, lat: pk.lat }, ...(who === 'kantor' ? { pick: null } : { adaP: true }) });
    if (isMob && step === 2) { if (who === 'kantor' && p.adaP) startPick('pasangan', { lon: pk.lon, lat: pk.lat }); else go(3); return; }
    setPicking(null);
  };
  useEffect(() => {
    if (!picking) return;
    const upd = () => { const y = pinOff()[1], d = y - pyRef.current; if (!d) return; pyRef.current = y; setPy(y); const m = map.current; if (m && ready.current) { skipRev.current = pkRef.current?.n ? { n: pkRef.current.n, a: pkRef.current.a } : null; m.panBy([0, -d], { duration: 0 }); } };
    upd(); const pc = document.querySelector('.pcard'); const ro = new ResizeObserver(upd); if (pc) ro.observe(pc); addEventListener('resize', upd);
    return () => { ro.disconnect(); removeEventListener('resize', upd); };
  }, [picking, isMob]);
  /* ---------- tombol back perangkat ---------- */
  const backRef = useRef();
  backRef.current = () => {
    const dr = document.querySelector('.drawer.open .dhead button'); if (dr) { dr.click(); return true; }
    const x = document.querySelector('.modal .mhead .x'); if (x) { x.click(); return true; }
    if (picking && !(isMob && step === 2)) { setPicking(null); return true; }
    if (isMob && step === 2 && picking === 'pasangan') { startPick('kantor'); return true; }
    if (step === 1) { if (sub) { setSub(sub - 1); return true; } return false; }
    if (step === 2) { go(1, 2); return true; }
    if (step === 3) { if (isMob && view3 === 'daftar') setView3('peta'); else go(2); return true; }
    if (step === 4) { if (isMob && view4 === 'peta') setView4('ringkas'); else go(3); return true; }
    if (step === 5) { go(4); return true; }
    return false;
  };
  useEffect(() => {
    const st = () => ({ ...(history.state || {}), hk: 1 });
    if (!history.state?.hk) history.pushState(st(), '');
    const on = () => { if (backRef.current?.()) history.pushState(st(), ''); else history.back(); };
    addEventListener('popstate', on);
    return () => removeEventListener('popstate', on);
  }, []);
  useEffect(() => { if (isMob && step === 2 && !picking) startPick('kantor'); }, [isMob, step, picking]);
  const gps = () => {
    if (!navigator.geolocation) { setPk((x) => ({ ...(x || {}), err: 'Perangkat tidak mendukung lokasi.' })); return; }
    navigator.geolocation.getCurrentPosition((g) => map.current?.easeTo({ center: [g.coords.longitude, g.coords.latitude], zoom: 16.5, offset: pinOff(), duration: 700 }),
      () => setPk((x) => ({ ...(x || {}), err: 'Lokasi perangkat tidak tersedia atau izin ditolak.' })), { enableHighAccuracy: true, timeout: 8000 });
  };

  /* ---------- kartu lokasi geser (HP, langkah 3) ---------- */
  const onTrack = () => {
    clearTimeout(trackT.current);
    trackT.current = setTimeout(() => {
      const el = trackEl.current; if (!el) return;
      const mid = el.scrollLeft + el.clientWidth / 2; let best = null, bd = 1e9;
      for (const c of el.children) { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = c; } }
      const id = best?.dataset.id; if (id && id !== pickIdRef.current) setP((x) => ({ ...x, pick: id }));
    }, 140);
  };
  useEffect(() => {
    if (mode !== 'map' || !p.pick) return;
    const t = trackEl.current, el = t?.querySelector(`[data-id="${p.pick}"]`); if (!el) return;
    const target = el.offsetLeft - (t.clientWidth - el.offsetWidth) / 2;
    if (Math.abs(t.scrollLeft - target) > 8) t.scrollTo({ left: target, behavior: 'smooth' });
  }, [p.pick, mode]);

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
    punya_rumah: kl.punya ? 'ya' : 'belum', bpjs_tk: p.bpjs, ktp_dki: p.ktpDki, hunian_sekarang: p.hunian, biaya_sekarang_jt: p.hunian === 'milik' ? '' : p.sewa, tempuh_mnt: p.tempuh, moda: p.moda,
    kantor: p.kantor?.n, kantor_pasangan: p.adaP ? p.pasangan?.n : '', maks_menit: p.maxMenit, lokasi_cocok: lok.length,
    lokasi_dipilih: sel ? nm(sel) : '', lokasi_nama: sel?.c.nama || '', jenis_lokasi: sel ? (isLahan(sel.c) ? 'lahan' : 'gedung') : '', stasiun: sel?.st[0] || '', jalan_kaki_mnt: sel?.jalanMnt || '', menit_hunikita: sel ? Math.round(sel.t) : '',
    tier: kl.tier || '-', kpr: kpr.k, tipe, harga_unit_jt: Math.round(sim.harga / 1e6), uang_muka: kl.dpBantu ? 'Rp0 · ' + kl.dpBantu : Math.round(sim.dp / 1e6) + ' jt', bunga: kpr.bunga, tenor_th: sim.tenor,
    cicilan: Math.round(sim.cicilan), persen_penghasilan: Math.round(pct), ...extra,
  });
  const send = async (rec) => { store.set('hk-antrian', [...(store.get('hk-antrian') || []), rec]); return flush(); };
  const emailOk = !reg.email.trim() || EMAIL.test(reg.email.trim());
  const ketOk = reg.k1 && reg.k2 && reg.k3, perOk = reg.perusahaan.trim().length >= 2;
  const daftar = async () => {
    if (!kl.ok) { setAju({ ...aju, s: 'err', msg: 'Profil Anda belum memenuhi syarat program.' }); return; }
    if (!ketOk || !perOk) { setAju({ ...aju, s: 'err', msg: !ketOk ? 'Setujui ketiga ketentuan keterjangkauan dulu.' : 'Isi nama perusahaan tempat Anda bekerja.' }); return; }
    if (!emailOk) { setAju({ ...aju, s: 'err', msg: 'Format email belum benar.' }); return; }
    const ref = aju.ref || 'HK-' + sesi.slice(0, 6).toUpperCase();
    setAju({ s: 'busy', ref, msg: '' });
    const left = await send(record({ ref, diajukan: 'ya', ketentuan_setuju: 'ya', perusahaan: reg.perusahaan.trim(), ...(reg.email.trim() ? { email: reg.email.trim() } : {}) }));
    setAju({ s: 'ok', ref, msg: left ? 'Tersimpan di perangkat; akan terkirim otomatis saat koneksi tersedia.' : '' });
    setFbOpen(true);
  };
  const kirimMasukan = async () => {
    const kurang = [!f.minat && 'no. 1', !f.pasokan && 'no. 2', !f.paham && 'no. 3', !f.prioritas && 'no. 4', !f.maks && 'no. 5', !f.pesan && 'no. 6', !f.khawatir.length && 'no. 7', f.khawatir.includes('Lainnya') && !f.khLain.trim() && 'isi kekhawatiran lainnya'].filter(Boolean);
    if (kurang.length) { setFb({ s: 'err', msg: 'Lengkapi dulu: ' + kurang.join(', ') + '.' }); return; }
    const kh = f.khawatir.map((k) => (k === 'Lainnya' && f.khLain.trim() ? 'Lainnya: ' + f.khLain.trim() : k)).join('; ');
    setFb({ s: 'busy', msg: '' });
    const left = await send(record({ inisial: f.nama, minat: f.minat, pilihan_pasokan: f.pasokan, paham_cicilan: f.paham, prioritas: f.prioritas, biaya_maks_jt: f.maks, pra_pesan: f.pesan, kekhawatiran: kh, komentar: f.kom, website: f.hp, ...(aju.ref ? { ref: aju.ref, diajukan: 'ya' } : { diajukan: 'tidak' }) }));
    setFb({ s: 'ok', msg: left ? 'Tersimpan di perangkat; akan terkirim otomatis saat koneksi tersedia.' : 'Terima kasih, masukan Anda tersimpan.' });
  };
  const jawab = [f.minat, f.pasokan, f.paham, f.prioritas, f.maks, f.pesan, f.khawatir.length && (!f.khawatir.includes('Lainnya') || f.khLain.trim())].filter(Boolean).length;
  const reset = () => { setFbOpen(false); setView3('peta'); setP({ ...P0 }); setF(F0); setReg(R0); setAju({ s: '', ref: '', msg: '' }); setFb({ s: '', msg: '' }); setSesi(uid()); setMaxStep(1); go(1); };

  if (!D) return <div className="stage"><div style={{ padding: 30 }} className="mut">Memuat peta dan data…</div></div>;

  /* ---------- teks bantuan ---------- */
  const tierTag = kl.tier === 1 ? 'Tier 1 · KPR FLPP rusun' : kl.tier === 2 ? 'Tier 2 · KPR MLT/komersial' : 'Belum memenuhi syarat';
  const infoProfil = <>
    <p>HUNIKITA mencocokkan pekerja Jakarta Selatan dengan <b>rumah susun di lahan & gedung negara dekat stasiun</b>, lalu menyusun simulasi cicilan dan pra-pemesanan.</p>
    <ul><li><b>Tier 1</b>: penghasilan ≤ batas MBR (Rp {A.mbrLajang} jt lajang / Rp {A.mbrNikah} jt menikah) → KPR FLPP rusun bunga {A.bungaFlpp}% tetap, tenor s.d. {A.tenorFlpp} tahun.</li>
      <li><b>Tier 2</b>: di atas batas MBR s.d. Rp {A.batasProgram} jt → KPR MLT BPJS Ketenagakerjaan atau KPR komersial, tanpa dana APBN; manfaatnya dari harga unit tanpa tanah.</li>
      <li><b>Rumah pertama</b>: yang sudah memiliki rumah tidak termasuk sasaran.</li>
      <li><b>Uang muka Rp0</b>: dibantu pinjaman uang muka PUMP BPJS Ketenagakerjaan (peserta) atau FPPR Pemprov DKI (pemegang KTP DKI).</li>
      <li><b>Kondisi sekarang</b> dipakai membandingkan biaya dan waktu tempuh. Data profil hanya disimpan di perangkat ini sampai Anda mendaftar minat.</li></ul>
  </>;
  const infoKantor = <ul><li>Geser peta sampai pin tepat di kantor, atau ketik nama gedung, kawasan, atau jalan lalu pilih dari daftar.</li>
    <li>Bila pasangan juga bekerja (dicentang di profil), lokasi kantor pasangan dipilih setelahnya.</li>
    <li>Cakupan prototipe: kantor di Jakarta Selatan; lokasi hunian dicari di seluruh DKI Jakarta.</li></ul>;
  const info3 = <ul>
    <li><b>Lokasi HUNIKITA</b> = gedung kurang termanfaatkan atau lahan kosong/negara yang berjarak ≤ {A.jalanMaks} m (±{Math.round(A.jalanMaks / A.vJalan)} menit jalan kaki) dari stasiun KRL, MRT, atau LRT. Lingkaran putus-putus = radius {A.jalanMaks} m dari stasiun.</li>
    <li>Diurutkan menurut <b>waktu tempuh ke kantor dengan transportasi umum</b>; atur batasnya (bawaan {A.menitMaks} menit).</li>
    <li>Waktu = jalan kaki ke stasiun + jarak garis lurus × {A.detour} ÷ {A.vTransit} km/jam + {A.aksesTransit} menit tunggu & jalan di sisi kantor. Estimasi, bukan rute sebenarnya.</li>
    <li>Kotak = gedung alih fungsi, belah ketupat hijau = bangunan baru di lahan. Semua lokasi <b>ilustratif</b>: tidak berarti gedung itu kosong atau lahan itu pasti tersedia.</li></ul>;
  const info4 = <ul>
    <li>Harga unit = luas × batas harga rusun subsidi per m² di kotanya (Kepmen PKP 23/KPTS/M/2026). Lahan tetap milik negara, jadi harga hanya menanggung bangunan.</li>
    <li><b>KPR FLPP rusun</b>: bunga {A.bungaFlpp}% tetap sampai lunas, tenor s.d. {A.tenorFlpp} tahun (Komite Tapera, Juni 2026).</li>
    <li><b>KPR MLT</b>: untuk peserta BPJS TK; bunga mengikuti BI-Rate (asumsi ±{A.bungaMlt}%), tenor s.d. {A.tenorMlt} tahun. <b>KPR komersial</b>: {A.bungaFix}% tetap {A.thFix} tahun, lalu mengambang ±{A.bungaFloat}%.</li>
    <li>Uang muka Rp0 bila dibantu PUMP/FPPR. Bantuan itu pinjaman terpisah dan belum dihitung di cicilan.</li>
    <li>Batas aman cicilan {A.rasio}% penghasilan. IPL ±Rp {(A.ipl / 1000).toLocaleString('id-ID')} rb/m² per bulan dihitung terpisah. Semua angka simulasi.</li></ul>;

  const Steps = (<>
    <div className="steps">
      <span className="fill" style={{ width: `calc(${((dispOf(step) - 1) / 3) * 100}% - ${((dispOf(step) - 1) / 3) * 24}px)` }} />
      {NAMES.map((n, i) => { const d = i + 1, s = d === 1 ? 1 : d + 1; return <button key={n} className={d === dispOf(step) ? 'cur' : d < dispOf(step) ? 'done' : ''} disabled={s > maxStep || (d >= 2 && (!profilOk || !p.kantor)) || (d >= 3 && !sel)} onClick={() => go(s)}><b>{d}</b>{n}</button>; })}
    </div>
    <div className="stepline"><div className="row between"><span>Langkah {dispOf(step)} dari 4 · <b>{NAMES[dispOf(step) - 1]}</b></span>{step === 3 && isMob && <button className="btn ghost sm" onClick={() => setView3('peta')}>Lihat di peta</button>}{isMob && (step === 1 || step >= 4) && <Info title={'Langkah ' + dispOf(step) + ' · ' + NAMES[dispOf(step) - 1]}>{step === 1 ? infoProfil : info4}</Info>}</div><i><span style={{ width: `${(dispOf(step) / 4) * 100}%` }} /></i></div>
  </>);
  const lokCard = (r, i) => {
    const on = r.c.id === p.pick;
    return (
      <div key={r.c.id} className={'area lokc' + (on ? ' open' : '')}>
        <button className="ahead" onClick={() => up({ pick: r.c.id })} aria-pressed={on}>
          <span className={'n' + (isLahan(r.c) ? ' lh' : '')}>{i + 1}</span>
          <span><b>{nm(r)}</b>
            <p className="mut">{jenisLok(r.c)}</p>
            <p>Tipe 36 · harga maks. {rp(36 * (r.c.kota === 'Pusat' ? A.hargaM2Pusat : r.c.kota === 'Timur' || r.c.kota === 'Utara' ? A.hargaM2TimUta : A.hargaM2))}</p>
            <span className="badges"><span className="bdg g">{r.jalanMnt} mnt jalan kaki</span><span className="bdg">St. {stBase(r.st[0])}</span></span></span>
          <span className="sc">±{Math.round(r.t)}<small>mnt ke kantor</small></span>
        </button>
        {on && <div className="abody">
          <p className="note">{r.c.nama} · Kec. {r.c.kec}, Jakarta {r.c.kota}{r.tr[1] ? ` · pasangan ±${Math.round(r.tr[1].menit)} mnt` : ''}{r.c.perkiraan ? ' · titik perkiraan' : ''}</p>
          <div className="facts"><div><b>{r.c.sk[0] + r.c.sk[1]}</b>PAUD/TK & SD ≤1 km</div><div><b>{r.c.sk[2] + r.c.sk[3]}</b>SMP & SMA ≤1 km</div><div><b>{r.c.fk[0]}</b>rumah sakit ≤2 km</div><div><b>{r.c.fk[1]}</b>puskesmas ≤2 km</div></div>
          <button className="btn wide" onClick={() => go(4)}>Simulasi cicilan di lokasi ini →</button>
        </div>}
      </div>
    );
  };
  let body, foot, popup = null, popup2 = null;
  if (step === 1) {
    const s1 = [<>
      <div className="kv"><span className="lab">Status</span><div className="seg sm">{['lajang', 'menikah'].map((v) => <button key={v} aria-pressed={p.status === v} onClick={() => up({ status: v, tipe: null, ...(v === 'lajang' ? { adaP: false } : {}) })}>{v === 'lajang' ? 'Lajang' : 'Menikah'}</button>)}</div></div>
      <div className="f"><div className="row between"><label className="lab" htmlFor="inc">{p.status === 'menikah' ? 'Penghasilan gabungan' : 'Penghasilan'} per bulan</label><span className="val">Rp {p.inc.toLocaleString('id-ID')} jt</span></div>
        <input id="inc" type="range" min="6" max="25" step="0.5" value={p.inc} onChange={(e) => up({ inc: +e.target.value, kpr: null })} /></div>
      <div className="kv"><span className="lab">Sudah punya rumah?</span><div className="seg sm">{[['belum', 'Belum'], ['ya', 'Sudah']].map(([v, l]) => <button key={v} aria-pressed={(kl.punya ? 'ya' : 'belum') === v} onClick={() => up({ punya: v, ...(v === 'belum' && p.hunian === 'milik' ? { hunian: 'sewa', sewa: '' } : {}) })}>{l}</button>)}</div></div>
      <div className="kv"><span className="lab">Peserta BPJS Ketenagakerjaan ≥1 tahun?</span><div className="seg sm">{YT.map(([v, l]) => <button key={v} aria-pressed={p.bpjs === v} onClick={() => up({ bpjs: v, kpr: null })}>{l}</button>)}</div></div>
      <div className="kv"><span className="lab">KTP DKI Jakarta?</span><div className="seg sm">{YT.map(([v, l]) => <button key={v} aria-pressed={p.ktpDki === v} onClick={() => up({ ktpDki: v })}>{l}</button>)}</div></div>
      <div className={'plan elig' + (kl.ok ? '' : ' no')}>
        <span className={'tag ' + (kl.tier === 1 ? 'ok' : kl.tier === 2 ? 'mid' : 'no')}>{tierTag}</span>
        <ul className="cek">{kl.syarat.map(([ok, t], i) => <li key={i} className={ok ? 'y' : 'n'}>{t}</li>)}<li className={kl.dpBantu ? 'y' : 'n'}>{kl.dpBantu ? `Uang muka Rp0 dibantu ${kl.dpBantu}` : 'Uang muka tidak dibantu (bukan peserta BPJS TK; FPPR hanya KTP DKI berpenghasilan ≤ Rp ' + A.fpprMaks.toLocaleString('id-ID') + ' jt)'}</li></ul>
      </div>
    </>, <>
      <Seg label="Tinggal sekarang" items={HUNIAN} value={p.hunian} onPick={(v) => v !== p.hunian && up({ hunian: v, sewa: '', ...(v === 'milik' ? { punya: 'ya' } : {}) })} />
      {p.hunian !== 'milik' ? <Uang id="sewa" req err={cek && kurangSewa} label={(p.hunian === 'keluarga' ? 'Kontribusi ke keluarga per bulan' : 'Sewa per bulan') + ' *'} hint={p.hunian === 'keluarga' ? 'Isi 0 bila tidak ada kontribusi.' : ''} value={p.sewa} onChange={(v) => up({ sewa: v })} />
        : <p className="note">Pemilik rumah tidak termasuk sasaran HUNIKITA (rumah pertama). Simulasi tetap bisa dilihat sebagai gambaran.</p>}
      <Num id="tmp" req err={cek && kurangTempuh} label="Waktu ke kantor sekarang (sekali jalan) *" value={p.tempuh} max={300} ph="contoh: 45" onChange={(v) => up({ tempuh: v })} unit="mnt" />
      <Seg label="Moda ke kantor sekarang" items={MODA} value={p.moda} onPick={(v) => up({ moda: v })} />
      {cek && !profilOk && <p className="errmsg">Lengkapi isian bertanda * dulu.</p>}
    </>, <>
      <p className="note intro">Opsional — dipakai menampilkan sekolah & fasilitas kesehatan di sekitar lokasi dan tipe unit yang disarankan.</p>
      {p.status === 'menikah' && <label className="check"><input type="checkbox" checked={p.adaP} onChange={(e) => up({ adaP: e.target.checked })} /> Pasangan juga bekerja (pilih kantornya juga)</label>}
      <div className="kv"><span className="lab">Anak</span>
        <div className="row stepper"><button className="btn ghost sm" aria-label="Kurangi anak" onClick={() => up({ anak: p.anak.slice(0, -1), tipe: null })}>−</button><b>{p.anak.length}</b><button className="btn ghost sm" aria-label="Tambah anak" onClick={() => p.anak.length < 5 && up({ anak: [...p.anak, 'Balita'], tipe: null })}>+</button></div></div>
      {p.anak.length > 0 && <div className="anaks">{p.anak.map((j, i) => <label key={i} className="anak"><span>Anak ke-{i + 1}</span><select aria-label={'Usia anak ke-' + (i + 1)} value={j} onChange={(e) => up({ anak: p.anak.map((x, k) => (k === i ? e.target.value : x)) })}>{ANAK.map((x) => <option key={x.k} value={x.k}>{x.l}</option>)}</select></label>)}</div>}
    </>];
    body = <>
      <Head noInfo={isMob} t={<>{SUB1[sub]} <small className="mut">{sub + 1}/4</small></>} info="Langkah 1 · Cek kelayakan">{infoProfil}</Head>
      {sub === 0 && <p className="note intro">Jawab beberapa pertanyaan singkat untuk melihat skema yang Anda penuhi, lalu pilih lokasi kantor.</p>}
      {s1[sub]}
    </>;
    const lanjut = (fn) => () => { if (sub === 1 && !profilOk) { setCek(true); return; } setCek(false); fn(); };
    foot = <>{sub ? <button className="btn ghost" onClick={() => setSub(sub - 1)} aria-label="Kembali">←</button> : <span />}{sub < 2 ? <button className="btn" onClick={lanjut(() => setSub(sub + 1))}>Lanjut: {SUB1[sub + 1].toLowerCase()} →</button> : <button className="btn" onClick={() => (profilOk ? go(2) : (setCek(true), setSub(1)))}>Lanjut: lokasi kantor →</button>}</>;
  } else if (step === 2) {
    body = <>
      <Head t={<>Di mana Anda bekerja? <small className="mut">4/4</small></>} info="Langkah 1 · Lokasi kantor">{infoKantor}</Head>
      <Search label="Kantor Anda" value={p.kantor} color="#0e5a88" letter="K" onPick={(v) => up({ kantor: v, pick: null })} onMapPick={() => startPick('kantor')} />
      {!p.kantor && <div className="chips hs" aria-label="Pilihan cepat">{KANTOR_CEPAT.map((k) => <button key={k[0]} onClick={() => up({ kantor: { n: k[0], lon: k[1], lat: k[2] }, pick: null })}>{k[0]}</button>)}</div>}
      {p.adaP && <Search label="Kantor pasangan" value={p.pasangan} color="#c48a00" letter="P" onPick={(v) => up({ pasangan: v })} onMapPick={() => startPick('pasangan')} />}
    </>;
    foot = <><button className="btn ghost" onClick={() => go(1, 2)} aria-label="Kembali ke profil">←</button><button className="btn" disabled={!p.kantor || (p.adaP && !p.pasangan)} onClick={() => go(3)}>Cari lokasi dekat stasiun →</button></>;
  } else if (step === 3) {
    body = <>
      <Head t="Lokasi dekat stasiun" info="Langkah 2 · Lokasi dekat stasiun">{info3}</Head>
      <div className="f"><label className="lab" htmlFor="mx">Maks. waktu ke kantor dengan transum: <b>{p.maxMenit} menit</b>{p.adaP ? ' (Anda & pasangan)' : ''}</label><input id="mx" type="range" min="15" max="60" step="5" value={p.maxMenit} onChange={(e) => up({ maxMenit: +e.target.value })} /></div>
      <div className="seg sm jenis">{[['semua', 'Semua'], ['lahan', 'Bangunan baru'], ['gedung', 'Alih fungsi gedung']].map(([v, l]) => <button key={v} aria-pressed={p.jenis === v} onClick={() => up({ jenis: v })}>{l}</button>)}</div>
      <p className="cnt"><b>{lok.length} lokasi</b> ≤{A.jalanMaks} m dari stasiun dan ≤{p.maxMenit} menit ke kantor</p>
      {lok.length === 0 && <p className="note">Belum ada lokasi dalam {p.maxMenit} menit. Naikkan batas waktu tempuh.</p>}
      {lok.slice(0, 12).map(lokCard)}
      {sel && !lok.slice(0, 12).includes(sel) && lokCard(sel, lokAll.indexOf(sel))}
    </>;
    foot = <><button className="btn ghost" onClick={() => go(2)} aria-label="Kembali">←</button><button className="btn" disabled={!sel} onClick={() => go(4)}>Simulasi cicilan →</button></>;
  } else if (!sel) {
    body = <p className="mut">Pilih lokasi dulu di langkah 2.</p>;
    foot = <><button className="btn ghost" onClick={() => go(3)}>← Lokasi</button><span /></>;
  } else {
    const c = sel.c, trip = sel.tr[0], hkOng = trip.ongkos * 2 * A.hariKerja;
    const pgOpt = PINGGIRAN.map((x) => ({ ...x, st: stIdx[x.stasiun] })).filter((x) => x.st).map((x) => ({ ...x, r: pinggiran(A, p, x.st) }));
    const pg = pgOpt.find((x) => x.id === p.ping) || [...pgOpt].sort((x, y) => x.r.menit - y.r.menit)[0];
    const col = [
      { h: 'Sekarang', biaya: now.biaya, ong: now.ongkosBln, menit: now.menit, stat: p.hunian === 'milik' ? 'Rumah sendiri' : p.hunian === 'keluarga' ? 'Keluarga' : 'Sewa', ok: '—' },
      { h: 'HUNIKITA', hk: true, biaya: sim.total, ong: hkOng, menit: trip.menit, stat: 'Milik (rusun)', ok: kl.ok ? 'Ya' : 'Tidak' },
      pg && { h: 'Subsidi pinggiran', biaya: pg.r.biaya, ong: pg.r.ongkosBln, menit: pg.r.menit, stat: 'Milik (tapak)', ok: pg.r.ok ? 'Ya' : 'Tidak' },
    ].filter(Boolean);
    const jam = (m) => ((m * 2 * A.hariKerja) / 60).toFixed(0);
    const dJam = ((now.menit - trip.menit) * 2 * A.hariKerja) / 60;
    const dok = ['KTP & Kartu Keluarga', 'NPWP', 'Slip gaji 3 bulan terakhir', 'Surat keterangan kerja dari perusahaan', 'Surat pernyataan belum memiliki rumah', ...(p.bpjs === 'ya' ? ['Kartu peserta BPJS Ketenagakerjaan'] : []), 'Rekening koran 3 bulan'];
    const simBox = <div className="simbox">
      <div className="row between"><span className={'tag ' + (kl.tier === 1 ? 'ok' : kl.tier === 2 ? 'mid' : 'no')}>{tierTag}</span><span className="mut sm">{c.berjalan ? 'Preseden' : 'Simulasi'}</span></div>
      <h3>{nm(sel)}</h3>
      <p className="sub">{jenisLok(c)} · {sel.jalanMnt} mnt jalan kaki ke St. {stBase(sel.st[0])} · ±{Math.round(trip.menit)} mnt ke kantor{sel.tr[1] ? ` · pasangan ±${Math.round(sel.tr[1].menit)}` : ''}</p>
      <div className="kv"><span className="lab">Tipe unit</span><div className="seg sm">{[21, 36, 45].map((v) => <button key={v} aria-pressed={tipe === v} onClick={() => up({ tipe: v })}>{v} m²</button>)}</div></div>
      {kl.tier === 2 && <div className="kv"><span className="lab">KPR</span><div className="seg sm">{opsi.map((o) => <button key={o.k} aria-pressed={kpr.k === o.k} disabled={!o.ok} onClick={() => up({ kpr: o.k, tenor: null })} title={o.ok ? o.n : 'Khusus peserta BPJS Ketenagakerjaan'}>{o.k === 'mlt' ? 'MLT BPJS TK' : 'Komersial'}</button>)}</div></div>}
      <dl className="simf">
        <div><dt>Harga unit ({tipe} m²)</dt><dd>{rpPenuh(sim.harga)}</dd></div>
        <div><dt>Uang muka</dt><dd>{kl.dpBantu ? <>Rp0 · {kl.dpBantu}</> : <>{rpPenuh(sim.dp)} ({kpr.dp}%)</>}</dd></div>
        <div><dt>Bunga</dt><dd>{kpr.k === 'flpp' ? `${kpr.bunga}% tetap sampai lunas` : kpr.ket}</dd></div>
      </dl>
      <div className="f tenor"><div className="row between"><label className="lab" htmlFor="tnr">Tenor</label><b>{sim.tenor} tahun</b></div><input id="tnr" type="range" min="5" max={kpr.tenorMaks} step="1" value={sim.tenor} onChange={(e) => up({ tenor: +e.target.value })} /></div>
      <div className={'cicil' + (pct > A.rasio ? ' over' : '')}>
        <small>Cicilan per bulan{sim.setelah ? ` (${A.thFix} tahun pertama)` : ''}</small>
        <b>{rp(sim.cicilan)}</b>
        <div className="bar"><span style={{ width: Math.min(100, pct / 0.5) + '%' }} /><i style={{ left: A.rasio / 0.5 + '%' }} /></div>
        <p><strong>{pct.toFixed(0)}% dari penghasilan</strong> · garis merah: batas aman {A.rasio}%</p>
        {sim.setelah && <p className="warn">Setelah tahun ke-{A.thFix}: ±{rp(sim.setelah)}/bln bila bunga mengambang {A.bungaFloat}%.</p>}
        <p className="mut">+ IPL {rp(sim.ipl)} → total {rp(sim.total)}/bln</p>
      </div>
      {!kl.ok && <p className="errmsg">Profil Anda belum memenuhi syarat ({kl.syarat.filter((x) => !x[0]).map((x) => x[1]).join('; ')}). Angka di atas hanya gambaran.</p>}
    </div>;
    const pastiBox = <div className="pasti">
      <h4>Cicilan pasti vs mengambang</h4>
      <GrafikCicilan tetap={kpr.k === 'flpp' ? sim.cicilan : ann0(A, sim)} awal={flt.awal} naik={flt.naik} naikMaks={flt.naikMaks} thFix={A.thFix} n={sim.tenor} />
      <ul className="leg"><li className="t"><b>{kpr.k === 'flpp' ? 'HUNIKITA (FLPP, tetap)' : 'FLPP bila memenuhi'}</b> {rp(kpr.k === 'flpp' ? sim.cicilan : ann0(A, sim))} sampai lunas</li>
        <li className="f"><b>KPR biasa</b> {rp(flt.awal)} selama {A.thFix} tahun, lalu ±{rp(flt.naik)}–{rp(flt.naikMaks)} bila bunga mengambang {A.bungaFloat.toLocaleString('id-ID')}–{A.bungaFloatMaks.toLocaleString('id-ID')}%</li></ul>
      <p className="note">Pokok {rp(sim.pokok)}, tenor {sim.tenor} tahun. Bunga mengambang mengikuti kisaran bank besar (Nov 2026).</p>
    </div>;
    const x4cmp = <>
      <div className="kpi"><div><b style={{ color: dJam >= 0 ? 'var(--green)' : 'var(--red)' }}>{dJam >= 0 ? 'Hemat' : 'Tambah'} {Math.abs(dJam).toFixed(0)} jam</b>di jalan per bulan</div><div><b>{rp(sim.total + hkOng - (now.biaya + now.ongkosBln))}</b>selisih hunian + transport vs sekarang</div></div>
      {pg && <div className="f" style={{ margin: '8px 0' }}><label className="lab" htmlFor="pg">Pembanding rumah subsidi pinggiran</label><select id="pg" value={pg.id} onChange={(e) => up({ ping: e.target.value })}>{pgOpt.map((x) => <option key={x.id} value={x.id}>{x.nama}</option>)}</select></div>}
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
      <p className="note">HUNIKITA = cicilan + IPL. Pembanding pinggiran: rumah tapak subsidi {rp(A.hargaTapak)}, KPR FLPP {A.bungaTapak}% {A.tenorFlpp} tahun, naik KRL. Sewa/kos sebagai acuan: Rusun Pasar Rumput Rp1,1–2,25 jt/bln.</p>
    </>;
    const x4lok = <div><h4>{c.nama}</h4>
      {c.berjalan && <p className="okmsg">Proyek yang sudah berjalan — ditampilkan sebagai <b>preseden</b> model lahan negara dekat stasiun yang direplikasi HUNIKITA.</p>}
      {isLahan(c) ? <>
        <p className="note">Lahan {fmtM2(c.luas)} · kepemilikan: {c.kep}. Dibangun baru sebagai rusun: ±{c.unit.toLocaleString('id-ID')} unit{c.unitTetap ? ' (angka dari sumber)' : ` (asumsi KLB ${Number(A.klbLahan).toLocaleString('id-ID')}, efisiensi ${A.efLahan}%, ${A.luasUnitLahan} m²/unit)`}.{c.perkiraan ? ' Titik di peta perkiraan.' : ''} {c.catatanData || ''} {c.catatan}</p>
        <p className="note">{c.kurasi ? 'Dipilih tim dari pemberitaan resmi/media arus utama.' : 'Ditandai sebagai lahan belum terbangun (greenfield) oleh kontributor OpenStreetMap — ilustratif, belum diverifikasi; kepemilikan perlu dicek di BPN/ATR.'} Jalur pemerintah: lahan negara/BUMN disewakan jangka panjang (KSP, BGS/BSG) atau KPBU; tanah telantar lewat penertiban (PP 20/2021).{' '}
          {(c.sumber || []).map(([l, u], i) => <span key={u}>{i ? ' · ' : 'Sumber: '}<a href={u} target="_blank" rel="noopener noreferrer">{l}</a></span>)}</p>
      </> : <p className="note">{c.kep === 'pemerintah' ? 'Aset pemerintah — dimanfaatkan atau dialihfungsikan tanpa biaya lahan (PP 27/2014 jo. PP 28/2020).' : 'Gedung swasta — disewa jangka panjang/dibeli pemerintah, atau lewat KPBU.'} {c.lantai ? c.lantai + ' lantai' : c.kompleks ? 'Kompleks' : '±4 lantai (perkiraan)'} · ±{c.unit} unit. Okupansi per gedung tidak tersedia terbuka — ilustratif. {c.catatan}</p>}
      <div className="plans">{!isLahan(c) && <FloorPlan t={tipe} />}<UnitPlan t={tipe} /></div>
      <div className="facts">{c.st.map((s) => <div key={s[0]}><b>{s[2]} m</b>{s[0]} ({s[1]})</div>)}<div><b>{c.halte500}</b>halte ≤500 m</div>
        {JEN.map((j, i) => <div key={j}><b>{c.sk[i]}</b>{j} ≤1 km</div>)}{['Rumah sakit', 'Puskesmas'].map((j, i) => <div key={j}><b>{c.fk[i]}</b>{j} ≤2 km</div>)}</div>
    </div>;
    const x4syarat = <>
      <ul className="cek">{kl.syarat.map(([ok, t], i) => <li key={i} className={ok ? 'y' : 'n'}>{t}</li>)}<li className={kl.dpBantu ? 'y' : 'n'}>{kl.dpBantu ? `Uang muka Rp0 dibantu ${kl.dpBantu}` : 'Uang muka tidak dibantu'}</li></ul>
      <span className="lab" style={{ marginTop: 10 }}>Dokumen yang perlu disiapkan</span>
      <ul className="dok">{dok.map((d) => <li key={d}>{d}</li>)}</ul>
    </>;
    const x4kunci = <>
      <p>Supaya unit tetap terjangkau bagi pekerja — bukan dibeli untuk investasi — setiap pembeli menyetujui tiga ketentuan:</p>
      <ul className="cek">{KETENTUAN.map(([k, t, d]) => <li key={k} className="y"><b>{t}.</b> {d}</li>)}</ul>
      <p className="note">Pelajaran dari apartemen bersubsidi yang banyak disewakan harian sehingga kurang nyaman bagi keluarga (mis. larangan sewa harian di Kalibata City, Pergub DKI 133/2019).</p>
    </>;
    const SEC4 = {
      cmp: ['Bandingkan biaya', 'Sekarang vs HUNIKITA vs rumah subsidi pinggiran', x4cmp],
      lok: [c.berjalan ? 'Preseden' : isLahan(c) ? 'Lahan & fasilitas' : 'Gedung & fasilitas', c.nama, x4lok],
      syarat: ['Syarat & dokumen', `${kl.ok ? 'Memenuhi' : 'Belum memenuhi'} · ${dok.length} dokumen`, x4syarat],
      kunci: ['Kunci keterjangkauan', 'Wajib dihuni, tanpa sewa harian, jual kembali berformula', x4kunci],
    };
    if (step === 4) {
      body = <>
        {!isMob && <Head t="Simulasi cicilan" info="Langkah 3 · Simulasi cicilan">{info4}</Head>}
        <div className="cpick"><button className="btn ghost sm" onClick={() => geser(-1)} aria-label="Lokasi sebelumnya">‹</button><select aria-label="Lokasi" value={p.pick} onChange={(e) => up({ pick: e.target.value })}>{(lok.includes(sel) ? lok : [sel, ...lok]).map((r) => <option key={r.c.id} value={r.c.id}>{nm(r)} · ±{Math.round(r.t)} mnt</option>)}</select><button className="btn ghost sm" onClick={() => geser(1)} aria-label="Lokasi berikutnya">›</button></div>
        {simBox}
        {pastiBox}
        {isMob && <button className="btn ghost sm wide" onClick={() => setView4('peta')}>Lihat lokasi & fasilitas di peta</button>}
        <nav className="menu4" aria-label="Detail">{Object.entries(SEC4).map(([k, [t, d]]) => <button key={k} onClick={() => setSec4(k)}><span><b>{t}</b><small>{d}</small></span><i aria-hidden="true">›</i></button>)}</nav>
      </>;
      foot = <><button className="btn ghost" onClick={() => go(3)} aria-label="Kembali ke lokasi">←</button><button className="btn" onClick={() => go(5)}>Lanjut: daftar minat →</button></>;
    } else {
      body = <>
        <Head t="Daftar minat (pra-pemesanan)" noInfo={isMob} info="Langkah 4 · Daftar minat"><ul><li>Daftar minat adalah <b>pra-pemesanan</b>: permintaan dikumpulkan per lokasi sebelum dibangun. Target percontohan: 400 pra-pemesanan terverifikasi untuk satu tower.</li><li>Verifikasi status kerja dan penghasilan dilakukan lewat <b>perusahaan mitra</b>; cicilan bisa dipotong dari gaji.</li><li>Simulasi: tidak ada pendaftaran sungguhan.</li></ul></Head>
        <div className="dcard">
          <div className="lokmini"><span className="tag mid">{tierTag}</span><b>{nm(sel)}</b><small>{c.nama} · {jenisLok(c)}</small></div>
          <dl className="simf"><div><dt>Unit</dt><dd>{tipe} m² · {rpPenuh(sim.harga)}</dd></div><div><dt>Cicilan</dt><dd>{rp(sim.cicilan)}/bln · {sim.tenor} th · {kpr.k === 'flpp' ? `${kpr.bunga}% tetap` : kpr.n}</dd></div><div><dt>Uang muka</dt><dd>{kl.dpBantu ? 'Rp0 · ' + kl.dpBantu : rpPenuh(sim.dp)}</dd></div></dl>
        </div>
        {kl.ok && <>
        <fieldset className="q ket"><legend><span>Ketentuan keterjangkauan *</span></legend>
          {KETENTUAN.map(([k, t, d]) => <label key={k} className="check"><input type="checkbox" checked={reg[k]} onChange={(e) => setReg({ ...reg, [k]: e.target.checked })} disabled={aju.s === 'ok'} /><span><b>{t}</b><small>{d}</small></span></label>)}
        </fieldset>
        <div className="f"><label className="lab" htmlFor="per">Verifikasi melalui perusahaan — nama perusahaan tempat Anda bekerja *</label>
          <input id="per" type="text" maxLength={120} autoComplete="organization" placeholder="contoh: PT Maju Bersama" value={reg.perusahaan} onChange={(e) => setReg({ ...reg, perusahaan: e.target.value })} disabled={aju.s === 'ok'} />
          <span className="note">Simulasi: HUNIKITA memverifikasi status kerja & penghasilan lewat perusahaan mitra.</span></div>
        <details className="qmore"><summary>Dokumen yang disiapkan <span className="mut">({dok.length})</span></summary><ul className="dok">{dok.map((d) => <li key={d}>{d}</li>)}</ul></details>
        <div className="f"><label className="lab" htmlFor="em">Email <span className="mut">(opsional, agar bisa dihubungi)</span></label>
          <input id="em" type="email" inputMode="email" autoComplete="email" placeholder="nama@contoh.com" maxLength={120} value={reg.email} onChange={(e) => setReg({ ...reg, email: e.target.value })} aria-invalid={!emailOk} disabled={aju.s === 'ok'} />
          <span className="note">Dengan mengisi email, Anda setuju dihubungi tim HUNIKITA untuk penelitian ini. Tidak dibagikan ke pihak lain.</span></div>
        </>}
        {aju.s === 'err' && <p className="errmsg">{aju.msg}</p>}
        {aju.s === 'ok' && <div className="done4"><span aria-hidden="true">✓</span><b>Minat tercatat · {aju.ref}</b><small>Data minat per lokasi dipakai untuk perencanaan pembangunan (simulasi). {aju.msg}</small>
          {fb.s === 'ok' ? <button className="btn wide" onClick={reset}>Mulai simulasi baru</button> : <button className="btn wide" onClick={() => setFbOpen(true)}>Isi masukan singkat →</button>}</div>}
        {!kl.ok && <div className="errmsg">Profil Anda belum memenuhi syarat program, jadi daftar minat tidak bisa dikirim. Pendapat Anda tetap kami butuhkan untuk menguji ide ini.
          {fb.s === 'ok' ? <button className="btn wide" onClick={reset}>Mulai simulasi baru</button> : <button className="btn wide" onClick={() => setFbOpen(true)}>Beri masukan saja →</button>}</div>}
      </>;
      foot = <><button className="btn ghost" onClick={() => go(4)} aria-label="Kembali ke simulasi">←</button>{aju.s === 'ok' ? <button className={'btn' + (fb.s === 'ok' ? ' ok' : '')} onClick={() => (fb.s === 'ok' ? reset() : setFbOpen(true))}>{fb.s === 'ok' ? '✓ Selesai · mulai baru' : 'Isi masukan →'}</button> : !kl.ok ? <button className={'btn' + (fb.s === 'ok' ? ' ok' : '')} onClick={() => (fb.s === 'ok' ? reset() : setFbOpen(true))}>{fb.s === 'ok' ? '✓ Selesai · mulai baru' : 'Beri masukan saja →'}</button> : <button className="btn" onClick={daftar} disabled={aju.s === 'busy'}>{aju.s === 'busy' ? 'Mengirim…' : 'Daftar minat (simulasi)'}</button>}</>;
    }
    if (sec4 && SEC4[sec4]) popup2 = <Modal title={SEC4[sec4][0]} onClose={() => setSec4(null)}>{SEC4[sec4][2]}</Modal>;
    popup = fbOpen && <Modal title={fb.s === 'ok' ? 'Terima kasih' : 'Bantu kami menguji ide ini'} onClose={() => setFbOpen(false)}>
      {fb.s === 'ok' ? <>
        <div className="okmsg">{fb.msg}</div>
        <button className="btn wide" onClick={reset}>Mulai simulasi baru</button>
        <button className="btn ghost wide" onClick={() => setFbOpen(false)}>Tutup</button>
      </> : <div className="fbk">
        <p className="note qprog">±1 menit · {jawab} dari 7 pertanyaan wajib terjawab</p>
        <Tanya n={1} done={!!f.minat} t="Seberapa mau Anda tinggal di hunian HUNIKITA seperti lokasi ini?">
          <div className="likert">{LIKERT.map((l, i) => <button key={i} type="button" aria-pressed={f.minat === i + 1} onClick={() => setF({ ...f, minat: i + 1 })}><b>{i + 1}</b><small>{l}</small></button>)}</div></Tanya>
        <Tanya n={2} done={!!f.pasokan} t="Bila harus memilih, Anda lebih suka tinggal di mana?">
          <Pilih items={PASOKAN} value={f.pasokan} onPick={(v) => setF({ ...f, pasokan: v })} /></Tanya>
        <Tanya n={3} done={!!f.paham} t="Menurut Anda, apa beda cicilan tetap dan cicilan mengambang?">
          <Pilih items={PAHAM} value={f.paham} onPick={(v) => setF({ ...f, paham: v })} /></Tanya>
        <Tanya n={4} done={!!f.prioritas} t="Mana yang paling penting bagi Anda?">
          <Pilih items={PRIO.map((k) => [k, k])} value={f.prioritas} onPick={(v) => setF({ ...f, prioritas: v })} /></Tanya>
        <Tanya n={5} done={!!f.maks} t="Berapa cicilan hunian per bulan yang sanggup Anda bayar?" hint={`Sebagai acuan: simulasi Anda ±${rp(sim.cicilan)}, ${p.hunian === 'keluarga' ? 'kontribusi' : 'biaya'} sekarang ${rp((p.sewa || 0) * 1e6)}.`}>
          <Pilih items={BIAYA} value={f.maks} onPick={(v) => setF({ ...f, maks: v })} /></Tanya>
        <Tanya n={6} done={!!f.pesan} t="Bersediakah Anda pra-pesan unit (tanpa bayar) agar lokasi ini diprioritaskan untuk dibangun?">
          <Pilih items={PESAN} value={f.pesan} onPick={(v) => setF({ ...f, pesan: v })} /></Tanya>
        <Tanya n={7} done={!!f.khawatir.length && (!f.khawatir.includes('Lainnya') || !!f.khLain.trim())} t="Apa kekhawatiran terbesar Anda?" hint="Boleh pilih lebih dari satu.">
          <Pilih multi items={KH.map((k) => [k, k])} value={f.khawatir} onPick={(k) => setF({ ...f, khawatir: f.khawatir.includes(k) ? f.khawatir.filter((x) => x !== k) : [...f.khawatir, k] })} />
          {f.khawatir.includes('Lainnya') && <input type="text" aria-label="Kekhawatiran lainnya" placeholder="Tulis kekhawatiran Anda" maxLength={200} value={f.khLain} onChange={(e) => setF({ ...f, khLain: e.target.value })} style={{ marginTop: 8 }} />}</Tanya>
        <details className="qmore"><summary>Komentar & inisial <span className="mut">(opsional)</span></summary>
          <div className="f"><label className="lab" htmlFor="kom">Komentar atau saran</label><textarea id="kom" maxLength={1000} value={f.kom} onChange={(e) => setF({ ...f, kom: e.target.value })} /></div>
          <div className="f"><label className="lab" htmlFor="nm">Inisial</label><input id="nm" type="text" maxLength={20} autoComplete="off" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></div></details>
        <div className="hp" aria-hidden="true"><input tabIndex={-1} value={f.hp} onChange={(e) => setF({ ...f, hp: e.target.value })} /></div>
        {fb.s === 'err' && <p className="errmsg">{fb.msg}</p>}
        <div className="row mfoot"><button className="btn" onClick={kirimMasukan} disabled={fb.s === 'busy'}>{fb.s === 'busy' ? 'Mengirim…' : 'Kirim masukan'}</button></div>
      </div>}
    </Modal>;
  }

  const carList = (() => { const l = lok.slice(0, 15); if (sel && !l.includes(sel)) l.push(sel); return l; })();
  return (
    <div className={'stage m-' + mode + ' s' + step} ref={stageEl}>
      <div ref={mapEl} className="map" aria-label="Peta Jakarta" />
      {mode === 'map' && <div className="mtop"><button className="btn ghost sm" onClick={() => go(2)} aria-label="Kembali">←</button><span className="grow">Langkah 2 dari 4 · <b>Lokasi dekat stasiun</b></span><Info title="Langkah 2 · Lokasi dekat stasiun">{info3}</Info></div>}
      {mode === 'map' && <div className="carousel">
        <div className="cbar"><span className="clab"><b>{lok.length} lokasi</b><small>maks. ke kantor (transum)</small></span>
          <span className="tstep"><button onClick={() => up({ maxMenit: Math.max(15, p.maxMenit - 5) })} aria-label="Kurangi batas waktu">−</button><b>{p.maxMenit} mnt</b><button onClick={() => up({ maxMenit: Math.min(60, p.maxMenit + 5) })} aria-label="Tambah batas waktu">+</button></span>
          <button className="btn ghost sm" onClick={() => setView3('daftar')}>Daftar</button></div>
        <div className="ctrack" ref={trackEl} onScroll={onTrack}>
          {carList.map((r) => { const on = r.c.id === p.pick; return (
            <div key={r.c.id} data-id={r.c.id} className={'ccard' + (on ? ' on' : '')} onClick={() => !on && up({ pick: r.c.id })}>
              <div className="hd"><span className={'n' + (isLahan(r.c) ? ' lh' : '')}>{lokAll.indexOf(r) + 1}</span><span className="grow"><b>{nm(r)}</b></span><span className="sc">±{Math.round(r.t)}<small>mnt</small></span></div>
              <p className="mut">{jenisLok(r.c)}</p>
              <p><span className="bdg g">{r.jalanMnt} mnt jalan kaki</span> St. {stBase(r.st[0])} · Kec. {r.c.kec}</p>
              <button className="btn sm wide" onClick={(e) => { e.stopPropagation(); up({ pick: r.c.id }); go(4); }}>Simulasi cicilan →</button>
            </div>); })}
          {lok.length === 0 && <div className="ccard">Belum ada lokasi dalam {p.maxMenit} menit. Ketuk <b>+</b> untuk menaikkan batas waktu tempuh.</div>}
        </div>
      </div>}
      {mode === 'explore' && sel && <>
        <div className="mtop"><button className="btn ghost sm" onClick={() => setView4('ringkas')} aria-label="Kembali ke simulasi">←</button><span className="grow">Langkah 3 dari 4 · <b>Lokasi & fasilitas</b></span>
          <Info title="Lokasi & fasilitas"><ul>
            <li>Geser dan perbesar peta untuk melihat lingkungan lokasi. Ketuk ikon untuk melihat nama tempat.</li>
            <li><b>Pendidikan</b> (cokelat): TK/PAUD, SD, SMP, SMA/SMK ≤1 km. <b>Kesehatan</b> (merah) ≤2 km: H = rumah sakit, + = puskesmas, + putih = klinik/dokter. Lingkaran putus-putus = {A.jalanMaks} m dari stasiun.</li>
            <li>Data OpenStreetMap, bisa belum lengkap.</li></ul></Info></div>
        <div className="xcard">
          <div className="hd"><button className="xnav" onClick={() => geser(-1)} aria-label="Lokasi sebelumnya">‹</button><span className="grow"><b>{nm(sel)}</b> <small className="mut">{jenisLok(sel.c)}</small></span><button className="xnav" onClick={() => geser(1)} aria-label="Lokasi berikutnya">›</button></div>
          <p>{rp(sim.cicilan)}/bln · {pct.toFixed(0)}% penghasilan · ±{Math.round(sel.t)} mnt ke kantor</p>
          <div className="chips hs xchips">
            {[['sekolah', `Sekolah ${SK_KIND.reduce((a, k) => a + (fasN[k] || 0), 0)}`], ['kesehatan', `Kesehatan ${FK_KIND.reduce((a, k) => a + (fasN[k] || 0), 0)}`], ['halte', 'Halte TJ'], ['radius', 'Radius stasiun'], ['gedung', 'Gedung'], ['lahan', 'Lahan']].map(([k, l]) =>
              <button key={k} aria-pressed={lay[k]} onClick={() => setLay((x) => ({ ...x, [k]: !x[k] }))}>{l}</button>)}
          </div>
          <div className="row mfoot"><button className="btn ghost" style={{ flex: 'none' }} onClick={() => setView4('ringkas')}>Simulasi</button><button className="btn" onClick={() => go(5)}>Daftar minat →</button></div>
        </div></>}
      <button className="north" ref={northEl} onClick={() => map.current?.easeTo({ bearing: 0, pitch: 0, duration: 500 })} aria-label="Arahkan peta ke utara" title="Arah utara">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 16 12h-8z" fill="#d40000" /><path d="M12 22 8 12h8z" fill="#8b95a5" /></svg></button>
      {picking && <div className="picker" style={{ '--py': py + 'px' }}>
        <div className="ptop">{!(isMob && step === 2) && <button className="btn ghost sm" onClick={() => setPicking(null)}>← Batal</button>}<Search bare label={'Cari kantor ' + (picking === 'kantor' ? 'Anda' : 'pasangan')} onPick={flyPick} /></div>
        <span className="cdot" /><div className="cpin" dangerouslySetInnerHTML={{ __html: pinSvg(picking === 'kantor' ? '#0e5a88' : '#c48a00', picking === 'kantor' ? 'K' : 'P') }} />
        <button className="gps" onClick={gps} aria-label="Gunakan lokasi saya" title="Lokasi saya"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg></button>
        <div className="pcard">
          {isMob && step === 2 && <div className="dtop in"><span className="grow">Langkah 1 dari 4 · <b>Lokasi kantor{picking === 'pasangan' ? ' pasangan' : ''}</b></span><Info title="Lokasi kantor">{infoKantor}</Info></div>}
          <small>Lokasi kantor {picking === 'kantor' ? 'Anda' : 'pasangan'}</small>
          <b>{!pk || pk.busy ? 'Mencari nama tempat…' : pk.n}</b>
          {pk && !pk.busy && pk.a && <span className="pk-a">{pk.a}</span>}
          {pk?.err ? <span className="errtxt">{pk.err}</span> : <span className="note">Geser peta sampai pin tepat di kantor{picking === 'kantor' ? ', atau pilih cepat:' : '.'}</span>}
          {isMob && step === 2 && picking === 'kantor' && <div className="chips hs" aria-label="Pilihan cepat">{KANTOR_CEPAT.map((k) => <button key={k[0]} onClick={() => flyPick({ n: k[0], lon: k[1], lat: k[2] })}>{k[0]}</button>)}</div>}
          <div className="row mfoot">
            {isMob && step === 2 && <button className="btn ghost" style={{ flex: 'none' }} onClick={() => (picking === 'pasangan' ? startPick('kantor') : go(1, 2))} aria-label={picking === 'pasangan' ? 'Kembali ke kantor Anda' : 'Kembali ke profil'}>←</button>}
            <button className="btn" disabled={!pk || pk.busy} onClick={confirmPick}>{!(isMob && step === 2) ? 'Pakai lokasi ini' : picking === 'kantor' && p.adaP ? 'Lanjut: kantor pasangan →' : 'Cari lokasi dekat stasiun →'}</button></div>
        </div>
      </div>}
      <div className={'legend' + (legend ? ' open' : '')}>
        <button className="ltog" onClick={() => setLegend(!legend)} aria-expanded={legend} aria-label="Keterangan peta">
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 1 6.5 10 11l9-4.5L10 2Zm-6.6 7.7L1 11l9 4.5 9-4.5-2.4-1.3L10 12.6 3.4 9.7Z" fill="currentColor" /></svg></button>
        <div className="lbody">
          {[['MRT', 'MRT', MODA_COL.MRT], ['KRL', 'KRL', MODA_COL.KRL], ['LRT', 'LRT', MODA_COL.LRT], ['radius', `Radius ${A.jalanMaks} m stasiun`, 'rgba(11,122,125,.35)', 99], ['gedung', 'Gedung alih fungsi', '#121418', 2], ['lahan', 'Lahan untuk bangunan baru', '#3d9a39', 'lhn'], ...(step >= 3 && sel ? [['sekolah', 'Sekolah ≤1 km', '#8a4f12', 3], ['kesehatan', 'Faskes ≤2 km', '#d40000', 3]] : []), ['halte', 'Halte TransJakarta', '#5b6270']].map(([k, l, c, r]) => (
            <label key={k}><input type="checkbox" checked={lay[k]} onChange={(e) => setLay((x) => ({ ...x, [k]: e.target.checked }))} /><i style={{ background: c, ...(r === 'lhn' ? { transform: 'rotate(45deg) scale(.8)' } : r ? { borderRadius: r } : {}) }} />{l}</label>))}
        </div>
      </div>
      <section className="panel" aria-label="Langkah">
        <div className="phead">{Steps}</div>
        <div className="pbody" ref={bodyEl}>{body}</div>
        <div className="pfoot">{foot}</div>
      </section>
      {popup}{popup2}
    </div>
  );
}
/** cicilan FLPP (pembanding) untuk pokok & tenor yang sama */
function ann0(A, sim) { const r = A.bungaFlpp / 1200, n = Math.min(sim.tenor, A.tenorFlpp) * 12; return (sim.pokok * r) / (1 - Math.pow(1 + r, -n)); }
