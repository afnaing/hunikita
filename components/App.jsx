'use client';
import { useEffect, useMemo, useRef, useState, useCallback } from 'react';
import { createPortal } from 'react-dom';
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
const PASOKAN = [['Gedung alih fungsi', 'Gedung alih fungsi', 'Lebih cepat siap, dekat pusat kota'], ['Bangunan baru di lahan kosong', 'Bangunan baru di lahan kosong', 'Lebih lama dibangun, unit bisa lebih banyak'], ['Sama saja', 'Sama saja']];
const NAMES = ['Profil', 'Kantor', 'Area', 'Solusi'];
const HUNIAN = [['sewa', 'Sewa/kos'], ['kpr', 'KPR/milik'], ['keluarga', 'Keluarga']];
const MODA = [['transit', 'Transum'], ['motor', 'Motor'], ['mobil', 'Mobil']];
const LAY0 = { MRT: true, KRL: true, LRT: true, gedung: true, lahan: true, sekolah: true, kesehatan: true, halte: false };
const PROTO = <><b>PROTOTYPE</b> - bukan layanan resmi. <Link href="/kebijakan#ketentuan">Ketentuan</Link> · <Link href="/kebijakan#bantuan">Bantuan</Link></>;
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} } };
const uid = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
const pinSvg = (c, l) => `<svg width="30" height="40" viewBox="0 0 30 40" aria-hidden="true"><path d="M15 39C15 39 2 23.5 2 14.5a13 13 0 0 1 26 0C28 23.5 15 39 15 39Z" fill="${c}" stroke="#fff" stroke-width="2.5"/><text x="15" y="19.5" text-anchor="middle" font-size="13" font-weight="800" fill="#fff" font-family="system-ui,sans-serif">${l}</text></svg>`;
/** Ikon peta digambar di kanvas lalu dipasang sebagai layer WebGL (ikut mulus saat zoom, tidak seperti penanda HTML) */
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
/** penanda lahan kosong: belah ketupat hijau */
const lhnImg = (col, s) => icon(s + 8, s + 8, (x) => {
  const c = s / 2 + 4; x.beginPath(); x.moveTo(c, 4); x.lineTo(4 + s, c); x.lineTo(c, 4 + s); x.lineTo(4, c); x.closePath();
  x.shadowColor = 'rgba(0,0,0,.3)'; x.shadowBlur = 3; x.fillStyle = col; x.fill(); x.shadowColor = 'transparent'; x.lineWidth = 2; x.strokeStyle = '#fff'; x.stroke();
});
const isLahan = (c) => c?.jenis === 'lahan';
/** Ikon fasilitas per jenis tempat (warna mengikuti peta OSM: pendidikan cokelat, kesehatan merah). */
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
    x.font = `800 ${f.t === '+' ? 17 : f.t.length > 2 ? 9.5 : 11}px system-ui, sans-serif`; x.fillText(f.t, 2 + tw / 2, 2 + h / 2 + (f.t === '+' ? 0.5 : 0.5));
  });
};
function inRing(x, y, r) { let o = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) o = !o; } return o; }
const inGeom = (g, x, y) => !!g && (g.type === 'Polygon' ? [g.coordinates] : g.coordinates).some((pl) => inRing(x, y, pl[0]) && !pl.slice(1).some((h) => inRing(x, y, h)));
const jarak = (m) => (m >= 1000 ? (m / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' km' : Math.round(m / 10) * 10 + ' m');
/** potensi unit lahan kosong: luas × KLB × efisiensi ÷ luas unit bruto (kecuali angka resmi dari sumber) */
const unitLahan = (A, k) => (k.unitTetap ? k.unit : Math.round((k.luas * A.klbLahan * (A.efLahan / 100)) / A.luasUnitLahan / 10) * 10);
const fmtM2 = (v) => (v >= 10000 ? (v / 10000).toLocaleString('id-ID', { maximumFractionDigits: 1 }) + ' ha' : Math.round(v).toLocaleString('id-ID') + ' m²');
const fc = (features) => ({ type: 'FeatureCollection', features });
const pt = (lon, lat, properties) => ({ type: 'Feature', properties, geometry: { type: 'Point', coordinates: [lon, lat] } });
const Pin = ({ c, l }) => <span className="pin" dangerouslySetInnerHTML={{ __html: pinSvg(c, l) }} />;
const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '-');
const P0 = { kantor: null, pasangan: null, adaP: false, status: 'menikah', anak: ['SD'], inc: 13.5, hunian: 'sewa', sewa: 3.5, disewakan: null, sewaLama: '', tempuh: 55, moda: 'motor', tipe: null, skema: null, maxMenit: 45, area: null, pick: null, ping: null };
const F0 = { minat: 0, pasokan: '', skema: null, maks: '', prioritas: '', khawatir: [], khLain: '', kom: '', nama: '', hp: '', email: '' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
/** Posisi ujung pin pemilih relatif pusat peta. Desktop: tengah area di kanan panel. HP: tengah ruang peta yang terlihat (antara kotak cari dan kartu bawah). */
const pinOff = () => {
  if (innerWidth > 760) return [227, 0];
  const mp = document.querySelector('.stage>.map'), pc = document.querySelector('.pcard'), pt = document.querySelector('.ptop');
  if (!mp || !pc) return [0, 0];
  const r = mp.getBoundingClientRect(), top = (pt ? pt.getBoundingClientRect().bottom : r.top) - r.top, bot = pc.getBoundingClientRect().top - r.top;
  return [0, Math.round(top + (bot - top) * 0.42 - r.height / 2 + 24)]; // sedikit di atas tengah agar jauh dari kartu bawah
};
const SUB1 = ['Keluarga', 'Keuangan', 'Perjalanan ke kantor'];

/* ---------------- data ---------------- */
function useData() {
  const [d, setD] = useState(null);
  const [cfg, setCfg] = useState(null);
  useEffect(() => {
    const get = (f) => fetch('/data/' + f).then((r) => r.json());
    Promise.all([get('kandidat.json'), get('stasiun.json'), get('kecamatan.geojson'), get('kota.geojson'), get('area.json'), get('mask.geojson'), get('lahan.geojson').catch(() => null)])
      .then(([kand, st, kec, kota, area, mask, lahan]) => {
        const kecF = { ...kec, features: kec.features.map((f) => ({ ...f, properties: { ...f.properties, id: slug(f.properties.nama) } })) };
        setD({ kand, st, kec: kecF, kota, area, mask, lahan });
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
      // lahan yang belum dimasukkan ke Sheet memakai pilihan bawaan
      const tampil = useSheet && (s || !isLahan(k)) ? !!s?.tampil : k.tampil;
      return { ...k, nama: (s && s.nama) || k.nama, catatan: s?.catatan || '', tampil, unit: isLahan(k) ? unitLahan(A, k) : k.unit };
    });
    const unit = Object.fromEntries(all.map((k) => [k.id, k.unit]));
    return { ...d, A, all, cand: all.filter((k) => k.tampil), unit, sumber: c.sumber };
  }, [d, cfg]);
}
let lazy = {};
const loadLazy = (f) => (lazy[f] ||= fetch('/data/' + f).then((r) => r.json()));

/* ---------------- search ---------------- */
// Alamat ala Google Maps: "Jl. M.H. Thamrin No. 1, Kec. Menteng, Jakarta Pusat 10310"
const KOTA_RE = /Jakarta (Pusat|Utara|Barat|Selatan|Timur)|Kepulauan Seribu|Tangerang Selatan|Tangerang|Bogor|Depok|Bekasi/i;
const JENIS = { office: 'Kantor', company: 'Kantor', government: 'Kantor pemerintah', bank: 'Bank', mall: 'Mal', hospital: 'Rumah sakit', university: 'Kampus', college: 'Kampus', school: 'Sekolah', station: 'Stasiun', hotel: 'Hotel', commercial: 'Kawasan komersial', apartments: 'Apartemen', residential: 'Permukiman', primary: 'Jalan', secondary: 'Jalan', tertiary: 'Jalan', residential_road: 'Jalan' };
// nama OSM yang terlalu umum ("Kantor", "Gedung") tidak membantu membedakan tempat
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
          // nama sama & berdekatan dengan hasil lokal → lengkapi alamat hasil lokal, jangan dobel
          const twin = loc.find((l) => l.n.toLowerCase() === n.toLowerCase() && hav(l.lon, l.lat, lon, lat) < 0.3);
          if (twin) { twin.a = x.a; twin.lokal = false; } else if (!on.some((o) => o.n === x.n && o.a === x.a)) on.push(x);
        }
      } catch {}
      if (!masih()) return;
      setRes([...loc, ...on].slice(0, 9));
      // hasil lokal yang belum punya nama jalan: lengkapi dari reverse geocoding (maks 3)
      await Promise.all(loc.filter((l) => l.lokal).slice(0, 3).map(async (l) => {
        const p = await reverse(l.lon, l.lat);
        if (p?.street) l.a = alamat({ street: p.street, housenumber: p.housenumber, postcode: p.postcode, district: p.district, city: p.city }, kec, l.lon, l.lat);
      }));
      if (masih()) setRes((cur) => cur.map((x) => ({ ...x })));
    }, 280);
  }, [q]);
  const pick = (x) => { document.activeElement?.blur?.(); onPick({ n: x.n, a: x.a, lon: x.lon, lat: x.lat }); setQ(''); setRes([]); }; // blur → keyboard HP tertutup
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

/** Input Rupiah berformat (2.500.000); nilai disimpan dalam juta */
const Uang = ({ id, label, value, onChange, unit = '/bln', hint, err, req, ph = 'isi nominal' }) => (
  <div className={'fld' + (err ? ' bad' : '')}><label className="lab" htmlFor={id}>{label}</label>
    <div className="unit rp"><b>Rp</b><input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder={ph}
      value={value === '' || value == null ? '' : Math.round(value * 1e6).toLocaleString('id-ID')}
      aria-required={req || undefined} aria-invalid={err || undefined}
      onChange={(e) => { const d = e.target.value.replace(/\D/g, '').slice(0, 10); onChange(d ? +d / 1e6 : ''); }} /><span>{unit}</span></div>{hint && <p className="note">{hint}</p>}</div>
);
/** Input bilangan bulat: boleh dikosongkan saat mengetik (kosong = belum diisi, bukan 0) */
const Num = ({ id, label, value, onChange, unit, max = 999, hint, err, req, ph = '' }) => (
  <div className={'fld' + (err ? ' bad' : '')}><label className="lab" htmlFor={id}>{label}</label>
    <div className="unit"><input id={id} type="text" inputMode="numeric" autoComplete="off" placeholder={ph} value={value === '' || value == null ? '' : value}
      aria-required={req || undefined} aria-invalid={err || undefined}
      onChange={(e) => { const d = e.target.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, String(max).length); onChange(d === '' ? '' : Math.min(max, +d)); }} />{unit && <span>{unit}</span>}</div>{hint && <p className="note">{hint}</p>}</div>
);

/* ---------------- kuesioner masukan ---------------- */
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
/** Tombol "?" bulat: membuka popup penjelasan */
function Info({ title, children }) {
  const [o, setO] = useState(false);
  return <><button type="button" className="qi" onClick={() => setO(true)} aria-label={'Penjelasan: ' + title}>?</button>{o && <Modal title={title} onClose={() => setO(false)}>{children}</Modal>}</>;
}
const Head = ({ t, info, children, noInfo }) => <div className="hrow"><h2>{t}</h2>{!noInfo && <Info title={info}>{children}</Info>}</div>;

/* ---------------- main ---------------- */
export default function App() {
  const D = useData();
  const [p, setP] = useState(() => { const s = store.get('hk-profil'); return s ? { ...P0, ...s, ...(s.disewakan === undefined && s.hunian === 'keluarga' && !s.sewa ? { sewa: '' } : {}), anak: (s.anak || []).map(normAnak), area: null, pick: null } : P0; });
  const [step, setStep] = useState(1); const [maxStep, setMaxStep] = useState(1);
  const [picking, setPicking] = useState(null);
  const [isMob, setIsMob] = useState(false); const [view3, setView3] = useState('peta'); const [view4, setView4] = useState('ringkas'); const [fasData, setFasData] = useState(null); const northEl = useRef(); const [sub, setSub] = useState(0); const [cekUang, setCekUang] = useState(false); const [pk, setPk] = useState(null);
  const trackEl = useRef(); const trackT = useRef(); const skipRev = useRef(null); const revT = useRef(); const onPickMove = useRef(); const areaRef = useRef(null); const pkRef = useRef(null);
  useEffect(() => { const q = matchMedia('(max-width:760px)'); const f = () => setIsMob(q.matches); f(); q.addEventListener('change', f); return () => q.removeEventListener('change', f); }, []);
  const mode = picking ? 'pick' : !isMob ? 'desk' : step === 1 ? 'form' : step === 2 ? 'pick' : step === 3 ? (view3 === 'peta' ? 'map' : 'form') : step === 4 && view4 === 'peta' ? 'explore' : 'sheet';
  const [sec4, setSec4] = useState(null);
  const [py, setPy] = useState(0); const pyRef = useRef(0);
  const [legend, setLegend] = useState(false);
  const [lay, setLay] = useState(LAY0);
  const [ajuOpen, setAjuOpen] = useState(false);
  const [f, setF] = useState(F0);
  const [aju, setAju] = useState({ s: '', ref: '', msg: '' });
  const [fb, setFb] = useState({ s: '', msg: '' });
  const [sesi, setSesi] = useState(uid);
  const up = (o) => setP((x) => ({ ...x, ...o }));
  const stageEl = useRef(); const mapEl = useRef(); const map = useRef(); const markers = useRef([]); const ready = useRef(false); const pickRef = useRef(null); const stepRef = useRef(1); const bodyEl = useRef();
  pickRef.current = picking; stepRef.current = step; areaRef.current = p.area; pkRef.current = pk;

  useEffect(() => { store.set('hk-profil', { ...p, area: null, pick: null }); }, [p]);

  const A = D?.A || A0;
  const tipe = p.tipe || tipeAuto(p);
  // isian uang wajib di profil: kosong tidak dibaca 0
  const kurangUang = [p.sewa === '' || p.sewa == null ? 'sewa' : null, p.hunian === 'kpr' && !p.disewakan ? 'disewakan' : null, p.hunian === 'kpr' && p.disewakan === 'ya' && !(p.sewaLama > 0) ? 'sewaLama' : null].filter(Boolean);
  const kurangTempuh = !(p.tempuh > 0);
  const profilOk = !kurangUang.length && !kurangTempuh;
  const areas = useMemo(() => (D && p.kantor ? D.area.map((a) => nilaiArea(A, p, a, (id) => D.unit[id])).sort((x, y) => y.skor - x.skor || x.t - y.t) : []), [D, A, p.kantor, p.pasangan, p.adaP, p.moda, p.anak]);
  const cocok = areas.filter((r) => r.tMax <= p.maxMenit);
  const rankOf = useMemo(() => new Map(areas.map((r, i) => [r.a.id, i + 1])), [areas]);
  const ar = areas.find((r) => r.a.id === p.area);
  const gedung = useMemo(() => (D && ar ? D.cand.filter((c) => ar.a.kand.includes(c.id)).map((c) => nilai(A, p, c)).sort((x, y) => y.skor - x.skor) : []), [D, A, ar, p]);
  const sel = gedung.find((r) => r.c.id === p.pick);
  // contoh yang ditawarkan (sama dengan daftar langkah 3): 5 gedung + 3 lahan teratas
  const contoh = useMemo(() => { const l = [...gedung.filter((g) => !isLahan(g.c)).slice(0, 5), ...gedung.filter((g) => isLahan(g.c)).slice(0, 3)]; return sel && !l.includes(sel) ? [...l, sel] : l; }, [gedung, sel]);
  const geserContoh = (d) => { const ids = [null, ...contoh.map((g) => g.c.id)], i = ids.indexOf(p.pick ?? null); up({ pick: ids[(i + d + ids.length) % ids.length] }); };
  // jumlah semua kandidat di area (untuk potensi unit) dan yang ditampilkan sebagai contoh
  const lhnId = (id) => id.startsWith('lw') || id.startsWith('lr') || id.startsWith('k-');
  const nGed = ar ? ar.a.kand.filter((id) => !lhnId(id)).length : 0, nLhn = ar ? ar.a.kand.length - nGed : 0;
  const cLhn = gedung.filter((g) => isLahan(g.c)).length;
  const jumlahContoh = gedung.length === cLhn || !cLhn ? gedung.length + (cLhn ? ' lahan' : ' gedung') : `${gedung.length - cLhn} gedung, ${cLhn} lahan`;
  const ketContoh = (c) => (isLahan(c) ? `Lahan ${fmtM2(c.luas)}${c.kurasi ? ' · ' + c.kep : ''}` : c.kep === 'pemerintah' ? 'Aset pemerintah' : 'Gedung swasta');
  const stIdx = useMemo(() => Object.fromEntries((D?.st || []).map((s) => [s[0], { lon: s[2], lat: s[3] }])), [D]);
  const kota = ar?.a.kota || 'Selatan';
  const sk = useMemo(() => skema(A, p, tipe, kota), [A, p, tipe, kota]);
  const rek = rekomendasi(sk, p.skema);
  const trip = sel ? { ...sel.tr[0], from: { lon: sel.c.lon, lat: sel.c.lat } } : ar?.tr[0];
  const tripP = sel ? sel.tr[1] : ar?.tr[1];
  // fasilitas langkah 4: sekitar gedung/lahan contoh (sekolah ≤1 km, kesehatan ≤2 km) atau di dalam kecamatan
  useEffect(() => { if (step === 4 && !fasData) Promise.all([loadLazy('sekolah.json'), loadLazy('faskes.json')]).then(([sc, fk]) => setFasData({ sc, fk })); }, [step, fasData]);
  const fas = useMemo(() => {
    if (!fasData || step !== 4 || !ar) return [];
    const g = sel ? null : D.kec.features.find((f) => f.properties.id === ar.a.id)?.geometry, bb = ar.a.bb;
    const ok = (x, y, km) => (sel ? hav(sel.c.lon, sel.c.lat, x, y) <= km : x >= bb[0] && x <= bb[2] && y >= bb[1] && y <= bb[3] && inGeom(g, x, y));
    const d = (x, y) => (sel ? ' · ' + jarak(hav(sel.c.lon, sel.c.lat, x, y) * 1000) : '');
    return [
      ...fasData.sc.filter((q) => q[2] < 4 && ok(q[0], q[1], 1)).map((q) => ({ k: SK_KIND[q[2]], lon: q[0], lat: q[1], n: `${q[3]} — ${FAS[SK_KIND[q[2]]].l}${d(q[0], q[1])}`, pr: 2 })),
      ...fasData.fk.filter((q) => q[2] < 3 && ok(q[0], q[1], 2)).map((q) => ({ k: FK_KIND[q[2]], lon: q[0], lat: q[1], n: `${q[3]} — ${FAS[FK_KIND[q[2]]].l}${d(q[0], q[1])}`, pr: q[2] === 2 ? 3 : 1 })),
    ];
  }, [fasData, step, ar, sel, D]);
  const fasN = useMemo(() => { const n = {}; fas.forEach((f) => { n[f.k] = (n[f.k] || 0) + 1; }); return n; }, [fas]);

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
      const empty = { type: 'FeatureCollection', features: [] };
      m.addSource('mask', { type: 'geojson', data: D.mask });
      m.addLayer({ id: 'mask', type: 'fill', source: 'mask', paint: { 'fill-color': '#f4f6f9', 'fill-opacity': 0.72 } });
      m.addSource('kota', { type: 'geojson', data: D.kota });
      m.addSource('kec', { type: 'geojson', data: D.kec });
      m.addLayer({ id: 'kec-fill', type: 'fill', source: 'kec', paint: { 'fill-color': ['case', ['==', ['get', 'id'], ''], '#0e5a88', '#0b7a7d'], 'fill-opacity': 0 } });
      m.addLayer({ id: 'kec-line', type: 'line', source: 'kec', paint: { 'line-color': '#8b95a5', 'line-width': 0.7, 'line-dasharray': [2, 2] } });
      m.addLayer({ id: 'kota-line', type: 'line', source: 'kota', paint: { 'line-color': '#121418', 'line-width': 1.6, 'line-opacity': 0.55 } });
      m.addLayer({ id: 'kec-sel', type: 'line', source: 'kec', filter: ['==', ['get', 'id'], ''], paint: { 'line-color': '#0e5a88', 'line-width': 3 } });
      m.addSource('st', { type: 'geojson', data: { type: 'FeatureCollection', features: D.st.map((s) => ({ type: 'Feature', properties: { n: s[0], m: s[1] }, geometry: { type: 'Point', coordinates: [s[2], s[3]] } })) } });
      for (const id of ['halte', 'fac', 'route', 'ring']) m.addSource(id, { type: 'geojson', data: empty });
      m.addSource('lahan', { type: 'geojson', data: D.lahan || empty });
      m.addLayer({ id: 'lahan-fill', type: 'fill', source: 'lahan', filter: ['in', ['get', 'id'], ['literal', []]], paint: { 'fill-color': '#4cb848', 'fill-opacity': ['case', ['==', ['get', 'id'], ''], 0.45, 0.25] } });
      m.addLayer({ id: 'lahan-line', type: 'line', source: 'lahan', filter: ['in', ['get', 'id'], ['literal', []]], paint: { 'line-color': '#2e8a2b', 'line-width': 1.5 } });
      m.addLayer({ id: 'ring', type: 'line', source: 'ring', paint: { 'line-color': '#0b7a7d', 'line-width': 1.5, 'line-dasharray': [3, 2] } });
      m.addLayer({ id: 'route', type: 'line', source: 'route', layout: { 'line-cap': 'round' }, paint: { 'line-color': ['get', 'c'], 'line-width': 3, 'line-dasharray': [2, 1.5] } });
      m.addLayer({ id: 'halte', type: 'circle', source: 'halte', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 10, 1.5, 15, 4], 'circle-color': '#5b6270', 'circle-opacity': 0.7 } });
      for (const [k, f] of Object.entries(FAS)) m.addImage('fas-' + k, fasImg(f), { pixelRatio: 2 });
      m.addLayer({ id: 'fac', type: 'symbol', source: 'fac', layout: { 'icon-image': ['concat', 'fas-', ['get', 'k']], 'icon-padding': 1, 'symbol-sort-key': ['get', 'pr'], 'icon-size': ['interpolate', ['linear'], ['zoom'], 12, 0.8, 15, 1.05] } });
      m.addLayer({ id: 'st', type: 'circle', source: 'st', paint: { 'circle-radius': ['interpolate', ['linear'], ['zoom'], 9, 2.5, 15, 7], 'circle-color': ['match', ['get', 'm'], 'MRT', MODA_COL.MRT, 'LRT', MODA_COL.LRT, MODA_COL.KRL], 'circle-stroke-color': '#fff', 'circle-stroke-width': 1.5 } });
      if (hasGlyph) {
        m.addLayer({ id: 'st-lab', type: 'symbol', source: 'st', minzoom: 12.5, layout: { 'text-field': ['get', 'n'], 'text-size': 11.5, 'text-offset': [0, 1.1], 'text-anchor': 'top', 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': '#121418', 'text-halo-color': '#fff', 'text-halo-width': 1.5 } });
        m.addLayer({ id: 'kec-lab', type: 'symbol', source: 'kec', minzoom: 11.3, layout: { 'text-field': ['get', 'nama'], 'text-size': 11, 'text-font': ['Noto Sans Regular'] }, paint: { 'text-color': '#5b6270', 'text-halo-color': '#fff', 'text-halo-width': 1.2 } });
      }
      m.addImage('pin-K', pinImg('#0e5a88', 'K'), { pixelRatio: 2 }); m.addImage('pin-P', pinImg('#c48a00', 'P'), { pixelRatio: 2 });
      m.addImage('ged', boxImg('#121418', 20), { pixelRatio: 2 }); m.addImage('ged-sel', boxImg('#0b7a7d', 28), { pixelRatio: 2 });
      m.addImage('lhn', lhnImg('#3d9a39', 22), { pixelRatio: 2 }); m.addImage('lhn-sel', lhnImg('#0b7a7d', 30), { pixelRatio: 2 });
      for (const id of ['ged', 'rank', 'pins']) m.addSource(id, { type: 'geojson', data: empty });
      m.addLayer({ id: 'ged', type: 'symbol', source: 'ged', layout: { 'icon-image': ['case', ['get', 'l'], ['case', ['get', 'sel'], 'lhn-sel', 'lhn'], ['case', ['get', 'sel'], 'ged-sel', 'ged']], 'icon-allow-overlap': true, 'icon-ignore-placement': true, 'symbol-sort-key': ['case', ['get', 'sel'], 1, 0] } });
      m.addLayer({ id: 'rank-c', type: 'circle', source: 'rank', paint: { 'circle-radius': 13, 'circle-color': '#0b7a7d', 'circle-stroke-color': '#fff', 'circle-stroke-width': 2 } });
      if (hasGlyph) m.addLayer({ id: 'rank-t', type: 'symbol', source: 'rank', layout: { 'text-field': ['to-string', ['get', 'r']], 'text-size': 13, 'text-font': ['Noto Sans Bold'], 'text-allow-overlap': true, 'text-ignore-placement': true }, paint: { 'text-color': '#fff' } });
      m.addLayer({ id: 'pins', type: 'symbol', source: 'pins', layout: { 'icon-image': ['get', 'img'], 'icon-anchor': 'bottom', 'icon-allow-overlap': true, 'icon-ignore-placement': true } });
      m.on('click', 'ged', (e) => { const id = e.features[0]?.properties.id; if (id) setP((x) => ({ ...x, pick: x.pick === id ? null : id })); });
      m.on('click', 'rank-c', (e) => { const id = e.features[0]?.properties.id; if (id && !pickRef.current) setP((x) => ({ ...x, area: id, pick: null })); });
      for (const id of ['ged', 'rank-c']) { m.on('mouseenter', id, () => { m.getCanvas().style.cursor = 'pointer'; }); m.on('mouseleave', id, () => { m.getCanvas().style.cursor = ''; }); }
      const pop = new maplibregl.Popup({ closeButton: false, offset: 10 });
      const lab = (pr) => (pr.m ? `Stasiun ${pr.n} (${pr.m})` : pr.h ? 'Halte ' + pr.n : pr.n);
      for (const id of ['st', 'fac', 'ged', 'halte']) {
        m.on('mouseenter', id, (e) => { m.getCanvas().style.cursor = 'pointer'; if (!mobile()) pop.setLngLat(e.lngLat).setText(lab(e.features[0].properties)).addTo(m); });
        m.on('mouseleave', id, () => { m.getCanvas().style.cursor = ''; if (!mobile()) pop.remove(); });
      }
      // HP: ketuk titik untuk melihat namanya
      const tap = new maplibregl.Popup({ closeButton: false, offset: 12, maxWidth: '240px' });
      for (const id of ['st', 'fac', 'halte']) m.on('click', id, (e) => { if (mobile() && !pickRef.current) tap.setLngLat(e.features[0].geometry.coordinates).setText(lab(e.features[0].properties)).addTo(m); });
      m.on('click', 'kec-fill', (e) => { if (pickRef.current || stepRef.current !== 3 || m.queryRenderedFeatures(e.point, { layers: ['ged', 'rank-c'] }).length) return; const id = e.features[0]?.properties.id; if (id) setP((x) => ({ ...x, area: id, pick: null })); });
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
    // kantor
    m.getSource('pins')?.setData(fc([['kantor', 'K'], ['pasangan', 'P']].filter(([k]) => p[k] && (k === 'kantor' || p.adaP) && picking !== k).map(([k, l]) => pt(p[k].lon, p[k].lat, { img: 'pin-' + l, n: p[k].n }))));
    // area: isi warna sesuai kecocokan
    const ok = new Set(step >= 3 ? cocok.slice(0, 10).map((r) => r.a.id) : []);
    const selId = step >= 3 && p.area ? p.area : '';
    m.setPaintProperty('kec-fill', 'fill-color', ['case', ['==', ['get', 'id'], selId], '#0e5a88', '#0b7a7d']);
    m.setPaintProperty('kec-fill', 'fill-opacity', ['case', ['==', ['get', 'id'], selId], 0.16, ['in', ['get', 'id'], ['literal', [...ok]]], 0.1, 0]);
    m.setFilter('kec-sel', ['==', ['get', 'id'], selId]);
    m.getSource('rank')?.setData(fc(step === 3 ? cocok.slice(0, 10).filter((r) => r.a.id !== p.area).map((r) => pt(r.a.anc[0], r.a.anc[1], { id: r.a.id, r: rankOf.get(r.a.id), n: r.a.nama })) : []));
    // gedung contoh di area terpilih
    const vis = step >= 3 && ar ? gedung.filter((g) => (isLahan(g.c) ? lay.lahan : lay.gedung)) : [];
    m.getSource('ged')?.setData(fc(vis.map((g) => pt(g.c.lon, g.c.lat, { id: g.c.id, sel: g.c.id === p.pick, l: isLahan(g.c), n: (isLahan(g.c) ? 'Lahan contoh: ' : 'Gedung contoh: ') + g.c.nama }))));
    const lids = vis.filter((g) => isLahan(g.c)).map((g) => g.c.id);
    for (const id of ['lahan-fill', 'lahan-line']) m.setFilter(id, ['in', ['get', 'id'], ['literal', lids]]);
    m.setPaintProperty('lahan-fill', 'fill-opacity', ['case', ['==', ['get', 'id'], p.pick || ''], 0.45, 0.25]);
    // rute
    const feats = [];
    const line = (a, b, c) => feats.push({ type: 'Feature', properties: { c }, geometry: { type: 'LineString', coordinates: [[a.lon, a.lat], [b.lon, b.lat]] } });
    if (step >= 3 && trip && p.kantor) { line(trip.from, p.kantor, '#0e5a88'); if (p.adaP && p.pasangan) line(sel ? trip.from : (ar.tr[1]?.from || trip.from), p.pasangan, '#c48a00'); }
    if (step === 4 && p.ping && p.kantor) { const s = stIdx[PINGGIRAN.find((x) => x.id === p.ping)?.stasiun]; if (s) line(s, p.kantor, '#8b95a5'); }
    m.getSource('route')?.setData({ type: 'FeatureCollection', features: feats });
    const ring = step === 4 && sel ? [{ type: 'Feature', geometry: { type: 'Polygon', coordinates: [Array.from({ length: 65 }, (_, i) => { const a = (i / 64) * 2 * Math.PI; return [sel.c.lon + (Math.cos(a) / 110.57) / Math.cos((sel.c.lat * Math.PI) / 180), sel.c.lat + Math.sin(a) / 110.57]; })] } }] : [];
    m.getSource('ring')?.setData({ type: 'FeatureCollection', features: ring });
    m.getSource('fac')?.setData(fc(fas.filter((f) => lay[FAS[f.k].g]).map((f) => pt(f.lon, f.lat, { k: f.k, n: f.n, pr: f.pr }))));
  }, [D, p, step, areas, gedung, tick, lay.gedung, lay.lahan, lay.sekolah, lay.kesehatan, fas, picking]);

  useEffect(() => {
    const m = map.current; if (!m || !ready.current) return;
    const on = ['MRT', 'LRT'].filter((k) => lay[k]).map((k) => ['==', ['get', 'm'], k]);
    if (lay.KRL) on.push(['!', ['in', ['get', 'm'], ['literal', ['MRT', 'LRT']]]]);
    const flt = on.length ? ['any', ...on] : ['==', ['get', 'm'], '-'];
    for (const id of ['st', 'st-lab']) if (m.getLayer(id)) m.setFilter(id, flt);
    if (lay.halte) loadLazy('halte.json').then((h) => m.getSource('halte')?.setData({ type: 'FeatureCollection', features: h.map((x) => ({ type: 'Feature', properties: { n: x[2], h: 1 }, geometry: { type: 'Point', coordinates: [x[0], x[1]] } })) }));
    else m.getSource('halte')?.setData({ type: 'FeatureCollection', features: [] });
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
    const tm = setTimeout(() => { m.resize(); const pad = padding();
    if (step === 4 && sel && mode === 'explore') { const dx = 1 / 110.57 / Math.cos((sel.c.lat * Math.PI) / 180), dy = 1 / 110.57; m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); m.fitBounds([[sel.c.lon - dx, sel.c.lat - dy], [sel.c.lon + dx, sel.c.lat + dy]], { padding: pad, duration: 800 }); return; }
    if (step === 4 && sel) { m.flyTo({ center: [sel.c.lon, sel.c.lat], zoom: 14.2, padding: pad, duration: 900 }); return; }
    if (mode === 'explore' && ar) { m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); m.fitBounds([[ar.a.bb[0], ar.a.bb[1]], [ar.a.bb[2], ar.a.bb[3]]], { padding: pad, duration: 800 }); return; }
    const pts = [];
    if (step >= 3 && ar) { pts.push([ar.a.bb[0], ar.a.bb[1]], [ar.a.bb[2], ar.a.bb[3]]); }
    else if (step === 3) cocok.slice(0, 6).forEach((r) => pts.push(r.a.anc));
    if (p.kantor) pts.push([p.kantor.lon, p.kantor.lat]); if (p.adaP && p.pasangan) pts.push([p.pasangan.lon, p.pasangan.lat]);
    if (!pts.length) { m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); m.fitBounds([[106.69, -6.37], [106.98, -6.09]], { padding: pad, duration: 0 }); }
    else if (pts.length === 1) m.flyTo({ center: pts[0], zoom: 13, padding: pad, duration: 800 });
    else if (pts.length > 1) { m.setPadding({ top: 0, bottom: 0, left: 0, right: 0 }); const b = pts.reduce((bb, q) => bb.extend(q), new maplibregl.LngLatBounds(pts[0], pts[0])); m.fitBounds(b, { padding: pad, maxZoom: 14, duration: 800 }); }
    }, 80);
    return () => clearTimeout(tm);
  }, [step, p.area, p.pick, p.kantor, p.pasangan, p.adaP, tick, p.maxMenit, mode, picking]);

  /* ---------- nav & lembar bawah ---------- */
  const go = useCallback((n, sb = 0) => { setStep(n); setSub(sb); setSec4(null); setView4('ringkas'); setMaxStep((m) => Math.max(m, n)); setPicking(null); bodyEl.current?.scrollTo(0, 0); }, []);
  const canNext = step === 2 ? !!p.kantor && (!p.adaP || !!p.pasangan) : true;
  useEffect(() => { bodyEl.current?.scrollTo(0, 0); }, [sub]);
  // langkah 3: area terbaik langsung terpilih agar peta & contoh gedung langsung tampil
  useEffect(() => { if (step === 3 && !p.area && cocok[0]) up({ area: cocok[0].a.id, pick: null }); }, [step, cocok[0]?.a.id]);

  /* ---------- pemilih lokasi (pin tetap di tengah) ---------- */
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
    up({ [who]: { n: pk.n, a: pk.a || '', lon: pk.lon, lat: pk.lat }, ...(who === 'kantor' ? { area: null, pick: null } : { adaP: true }) });
    if (isMob && step === 2) { if (who === 'kantor' && p.adaP) startPick('pasangan', { lon: pk.lon, lat: pk.lat }); else go(3); return; }
    setPicking(null);
  };
  // pin pemilih ikut tinggi kartu bawah; peta digeser agar titik di bawah pin tidak berubah
  useEffect(() => {
    if (!picking) return;
    const upd = () => { const y = pinOff()[1], d = y - pyRef.current; if (!d) return; pyRef.current = y; setPy(y); const m = map.current; if (m && ready.current) { skipRev.current = pkRef.current?.n ? { n: pkRef.current.n, a: pkRef.current.a } : null; m.panBy([0, -d], { duration: 0 }); } };
    upd(); const pc = document.querySelector('.pcard'); const ro = new ResizeObserver(upd); if (pc) ro.observe(pc); addEventListener('resize', upd);
    return () => { ro.disconnect(); removeEventListener('resize', upd); };
  }, [picking, isMob]);
  /* ---------- tombol back perangkat mengikuti langkah aplikasi ---------- */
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
    return false;
  };
  useEffect(() => {
    const st = () => ({ ...(history.state || {}), hk: 1 });
    if (!history.state?.hk) history.pushState(st(), '');
    const on = () => { if (backRef.current?.()) history.pushState(st(), ''); else history.back(); };
    addEventListener('popstate', on);
    return () => removeEventListener('popstate', on);
  }, []);
  // HP: langkah 2 = peta pemilih kantor
  useEffect(() => { if (isMob && step === 2 && !picking) startPick('kantor'); }, [isMob, step, picking]);
  const gps = () => {
    if (!navigator.geolocation) { setPk((x) => ({ ...(x || {}), err: 'Perangkat tidak mendukung lokasi.' })); return; }
    navigator.geolocation.getCurrentPosition((g) => map.current?.easeTo({ center: [g.coords.longitude, g.coords.latitude], zoom: 16.5, offset: pinOff(), duration: 700 }),
      () => setPk((x) => ({ ...(x || {}), err: 'Lokasi perangkat tidak tersedia atau izin ditolak.' })), { enableHighAccuracy: true, timeout: 8000 });
  };

  /* ---------- kartu area geser (HP, langkah 3) ---------- */
  const onTrack = () => {
    clearTimeout(trackT.current);
    trackT.current = setTimeout(() => {
      const el = trackEl.current; if (!el) return;
      const mid = el.scrollLeft + el.clientWidth / 2; let best = null, bd = 1e9;
      for (const c of el.children) { const d = Math.abs(c.offsetLeft + c.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = c; } }
      const id = best?.dataset.id; if (id && id !== areaRef.current) setP((x) => ({ ...x, area: id, pick: null }));
    }, 140);
  };
  useEffect(() => {
    if (mode !== 'map' || !p.area) return;
    const t = trackEl.current, el = t?.querySelector(`[data-id="${p.area}"]`); if (!el) return;
    const target = el.offsetLeft - (t.clientWidth - el.offsetWidth) / 2;
    if (Math.abs(t.scrollLeft - target) > 8) t.scrollTo({ left: target, behavior: 'smooth' });
  }, [p.area, mode]);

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
    hunian_sekarang: p.hunian, biaya_sekarang_jt: p.sewa, sewa_rumah_lama_jt: p.hunian === 'kpr' ? (p.disewakan === 'ya' ? p.sewaLama : 0) : '', tempuh_mnt: p.tempuh, moda: p.moda,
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
    const kurang = [!f.minat && 'no. 1', !f.pasokan && 'no. 2', !f.prioritas && 'no. 3', !f.maks && 'no. 4', !f.khawatir.length && 'no. 5', f.khawatir.includes('Lainnya') && !f.khLain.trim() && 'isi kekhawatiran lainnya', !f.skema && 'no. 6'].filter(Boolean);
    if (kurang.length) { setFb({ s: 'err', msg: 'Lengkapi dulu: ' + kurang.join(', ') + '.' }); return; }
    if (!emailOk) { setFb({ s: 'err', msg: 'Format email belum benar.' }); return; }
    const kh = f.khawatir.map((k) => (k === 'Lainnya' && f.khLain.trim() ? 'Lainnya: ' + f.khLain.trim() : k)).join('; ');
    setFb({ s: 'busy', msg: '' });
    const left = await send(record({ inisial: f.nama, minat: f.minat, pilihan_pasokan: f.pasokan, skema_pilihan: f.skema || '-', biaya_maks_jt: f.maks, prioritas: f.prioritas, kekhawatiran: kh, komentar: f.kom, website: f.hp, ...kontak(), ...(aju.ref ? { ref: aju.ref, diajukan: 'ya' } : {}) }));
    setFb({ s: 'ok', msg: left ? 'Tersimpan di perangkat; akan terkirim otomatis saat koneksi tersedia.' : 'Terima kasih, masukan Anda tersimpan.' });
  };
  const jawab = [f.minat, f.pasokan, f.prioritas, f.maks, f.khawatir.length && (!f.khawatir.includes('Lainnya') || f.khLain.trim()), f.skema].filter(Boolean).length;
  const reset = () => { setAjuOpen(false); setView3('peta'); setP({ ...P0 }); setF(F0); setAju({ s: '', ref: '', msg: '' }); setFb({ s: '', msg: '' }); setSesi(uid()); setMaxStep(1); go(1); };

  if (!D) return <div className="stage"><div style={{ padding: 30 }} className="mut">Memuat peta dan data…</div></div>;

  /* ---------- panel ---------- */
  const inc = p.inc * 1e6;
  const mbr = mbrOf(A, p);

  const info3 = <>
        <p>Kecamatan di DKI diurutkan menurut <b>skor kecocokan</b> dengan kantor dan keluarga Anda. Geser <b>waktu tempuh maksimal</b> untuk menyaring, lalu ketuk area (di daftar atau di peta) untuk melihat detail.</p>
        <ul><li><b>Skor</b> (0–100): waktu tempuh ke kantor 50% (penuh bila ≤15 mnt, nol bila ≥75 mnt), stasiun di area 15%, sekolah/PAUD/puskesmas sesuai anak 15%, rumah sakit & puskesmas 10%, potensi unit 10%.</li>
          <li><b>Waktu tempuh</b> = jarak garis lurus × {A.detour} ÷ kecepatan rata-rata moda, dari stasiun terbaik di area atau titik tengah area. Estimasi, bukan rute sebenarnya.</li>
          <li><b>Potensi unit</b> dihitung dari gedung kurang termanfaatkan dan lahan kosong yang terpetakan (ilustratif), dan hanya menambah sedikit pada skor; waktu tempuh tetap penentu utama.</li>
          <li><b>Contoh gedung</b> (kotak) dan <b>lahan kosong</b> (belah ketupat hijau) hanya opsi untuk membayangkan wujud hunian; tidak berarti gedung itu kosong atau lahan itu pasti tersedia.</li></ul>
  </>;
  const infoKantor = <>
        <ul><li>Geser peta sampai pin tepat di kantor, atau ketik nama gedung, kawasan, atau jalan lalu pilih dari daftar.</li>
          <li>Bila pasangan juga bekerja (dicentang di profil), lokasi kantor pasangan dipilih setelahnya: area dinilai dari dua kantor sekaligus.</li>
          <li>Cakupan prototipe: kantor di Jakarta Selatan; hunian dicari di seluruh DKI Jakarta.</li></ul>
  </>;
  const infoProfil = <>
        <p>HUNIKITA mencarikan <b>hunian program pemerintah dekat kantor Anda</b>, lalu menyusun rencana biaya dan cara mengaksesnya. Profil dipakai untuk menentukan <b>skema yang Anda penuhi</b>, tipe unit, dan fasilitas yang dinilai di sekitar hunian.</p>
        <ul><li><b>Pasangan juga bekerja</b> (bila menikah): kantor pasangan ikut dipilih, area dinilai dari dua kantor.</li>
          <li><b>Anak</b>: dipakai menilai PAUD/TK, sekolah, dan puskesmas di area hunian.</li>
          <li><b>Penghasilan</b>: penghasilan rumah tangga per bulan. Batas MBR Jabodetabek Rp {A.mbrLajang} jt (lajang) / Rp {A.mbrNikah} jt (menikah) — berhak skema milik bersubsidi (FLPP). Di atas itu sampai Rp {A.batasProgram} jt = <i>missing middle</i>: skema sewa dan sewa-beli.</li>
          <li><b>Tempat tinggal sekarang</b>: pemilik rumah/KPR tidak berhak skema milik bersubsidi, tetapi tetap bisa <b>sewa terjangkau dekat kantor</b>; cicilan rumah lama ikut dihitung (dikurangi sewanya bila disewakan).</li>
          <li><b>Transum</b> = transportasi umum: KRL, MRT, LRT, atau bus TransJakarta.</li>
          <li><b>Waktu tempuh</b> sekali jalan, dipakai membandingkan kondisi sekarang dengan HUNIKITA.</li>
          <li>Data profil hanya disimpan di perangkat ini sampai Anda mengajukan minat.</li></ul>
  </>;
  const info4 = <>
        <p>Rencana yang paling sesuai dengan profil Anda. Ubah <b>tipe unit</b> atau pilih <b>skema</b> lain untuk melihat perbedaannya.</p>
        <ul><li><b>Skema A · Sewa terjangkau</b>: sewa jangka panjang di bawah harga pasar; terbuka juga bagi pemilik rumah yang jauh dari kantor.</li>
          <li><b>Skema B · Sewa-beli</b>: sewa yang menjadi cicilan kepemilikan; untuk <i>missing middle</i> yang belum punya rumah.</li>
          <li><b>Skema C · Milik bersubsidi (FLPP)</b>: KPR bunga {A.bungaC}% {A.tenorC} tahun; untuk MBR yang belum punya rumah.</li>
          <li><b>Tipe unit</b>: 21 m² studio · 36 m² dua kamar · 45 m² tiga kamar. Harga mengikuti batas harga rusun subsidi per kota; IPL ±Rp {(A.ipl / 1000).toLocaleString('id-ID')} rb/m².</li>
          <li><b>Pembanding pinggiran</b>: rumah tapak subsidi {rp(A.hargaTapak)}, KPR {A.bungaC}% {A.tenorC} tahun, naik KRL; {A.hariKerja} hari kerja pulang-pergi.</li>
          <li>Di peta: lingkaran putus-putus = 1 km dari gedung contoh; ikon cokelat = sekolah, merah = rumah sakit/puskesmas/klinik.</li>
          <li>Alur layanan dan dokumen bersifat ilustratif. Semua angka estimasi.</li></ul>
  </>;
  const Steps = (<>
    <div className="steps">
      <span className="fill" style={{ width: `calc(${((step - 1) / 3) * 100}% - ${((step - 1) / 3) * 24}px)` }} />
      {NAMES.map((n, i) => <button key={n} className={i + 1 === step ? 'cur' : i + 1 < step ? 'done' : ''} disabled={i + 1 > maxStep || (i + 1 >= 2 && !profilOk) || (i + 1 >= 3 && !p.kantor) || (i + 1 === 4 && !p.area)} onClick={() => go(i + 1)}><b>{i + 1}</b>{n}</button>)}
    </div>
    <div className="stepline"><div className="row between"><span>Langkah {step} dari 4 · <b>{NAMES[step - 1]}</b></span>{step === 3 && isMob && <button className="btn ghost sm" onClick={() => setView3('peta')}>Lihat di peta</button>}{isMob && (step === 1 || step === 4) && <Info title={'Langkah ' + step + ' · ' + NAMES[step - 1]}>{step === 1 ? infoProfil : info4}</Info>}</div><i><span style={{ width: `${(step / 4) * 100}%` }} /></i></div>
  </>);
  let body, foot, popup = null, popup2 = null, ajuBtn = null;
  if (step === 1) {
    const s1 = [<>
      <div className="kv"><span className="lab">Status</span><div className="seg sm">{['lajang', 'menikah'].map((v) => <button key={v} aria-pressed={p.status === v} onClick={() => up({ status: v, tipe: null, ...(v === 'lajang' ? { adaP: false } : {}) })}>{v === 'lajang' ? 'Lajang' : 'Menikah'}</button>)}</div></div>
      {p.status === 'menikah' && <label className="check"><input type="checkbox" checked={p.adaP} onChange={(e) => up({ adaP: e.target.checked })} /> Pasangan juga bekerja</label>}
      <div className="kv"><span className="lab">Anak</span>
        <div className="row stepper"><button className="btn ghost sm" aria-label="Kurangi anak" onClick={() => up({ anak: p.anak.slice(0, -1), tipe: null })}>−</button><b>{p.anak.length}</b><button className="btn ghost sm" aria-label="Tambah anak" onClick={() => p.anak.length < 5 && up({ anak: [...p.anak, 'Balita'], tipe: null })}>+</button></div></div>
      {p.anak.length > 0 && <div className="anaks">{p.anak.map((j, i) => <label key={i} className="anak"><span>Anak ke-{i + 1}</span><select aria-label={'Usia anak ke-' + (i + 1)} value={j} onChange={(e) => up({ anak: p.anak.map((x, k) => (k === i ? e.target.value : x)) })}>{ANAK.map((x) => <option key={x.k} value={x.k}>{x.l}</option>)}</select></label>)}</div>}
    </>, <>
      <div className="f"><div className="row between"><label className="lab" htmlFor="inc">Penghasilan rumah tangga</label><span className="val">Rp {p.inc.toLocaleString('id-ID')} jt/bln <span className={'tag ' + (p.inc <= mbr ? ['ok', 'MBR'] : p.inc <= A.batasProgram ? ['mid', 'Missing middle'] : ['no', 'Di atas sasaran'])[0]}>{(p.inc <= mbr ? ['ok', 'MBR'] : p.inc <= A.batasProgram ? ['mid', 'Missing middle'] : ['no', 'Di atas sasaran'])[1]}</span></span></div>
        <input id="inc" type="range" min="6" max="25" step="0.5" value={p.inc} onChange={(e) => up({ inc: +e.target.value })} /></div>
      <div className="f"><span className="lab">Tinggal sekarang</span>
        <div className="seg sm">{HUNIAN.map(([v, l]) => <button key={v} aria-pressed={p.hunian === v} onClick={() => v !== p.hunian && up({ hunian: v, sewa: '', skema: null })}>{l}</button>)}</div></div>
      <Uang id="sewa" req err={cekUang && kurangUang.includes('sewa')} label={(p.hunian === 'kpr' ? 'Cicilan KPR per bulan' : p.hunian === 'keluarga' ? 'Kontribusi ke keluarga per bulan' : 'Sewa per bulan') + ' *'} hint={p.hunian === 'keluarga' ? 'Isi 0 bila tidak ada kontribusi.' : ''} value={p.sewa} onChange={(v) => up({ sewa: v })} />
      {p.hunian === 'kpr' && <div className="f"><span className="lab">Rumah lama disewakan? *</span>
        <div className={'seg sm' + (cekUang && kurangUang.includes('disewakan') ? ' bad' : '')}>{[['ya', 'Ya, disewakan'], ['tidak', 'Tidak']].map(([v, l]) => <button key={v} aria-pressed={p.disewakan === v} onClick={() => up({ disewakan: v, ...(v === 'tidak' ? { sewaLama: '' } : {}) })}>{l}</button>)}</div></div>}
      {p.hunian === 'kpr' && p.disewakan === 'ya' && <Uang id="sl" req err={cekUang && kurangUang.includes('sewaLama')} label="Pendapatan sewa rumah lama per bulan *" value={p.sewaLama} onChange={(v) => up({ sewaLama: v })} />}
      {cekUang && kurangUang.length > 0 && <p className="errmsg">Lengkapi isian bertanda * dulu.</p>}
    </>, <>
      <Num id="tmp" req err={cekUang && kurangTempuh} label="Waktu ke kantor (sekali jalan) *" value={p.tempuh} max={300} ph="contoh: 45" onChange={(v) => up({ tempuh: v })} unit="mnt" />
      <div className="f"><span className="lab">Moda ke kantor</span><div className="seg sm">{MODA.map(([v, l]) => <button key={v} aria-pressed={p.moda === v} onClick={() => up({ moda: v })}>{l}</button>)}</div></div>
      {cekUang && kurangTempuh && <p className="errmsg">Isi waktu ke kantor (lebih dari 0 menit).</p>}
    </>];
    body = <>
      <Head noInfo={isMob} t={<>{SUB1[sub]} <small className="mut">{sub + 1}/3</small></>} info="Langkah 1 · Profil">{infoProfil}</Head>
      {sub === 0 && <p className="note intro">Isi profil singkat dalam 3 bagian, lalu pilih lokasi kantor. Data hanya disimpan di perangkat ini.</p>}
      {s1[sub]}
    </>;
    const lanjut = (fn) => () => { if ((sub === 1 && kurangUang.length) || (sub === 2 && kurangTempuh)) { setCekUang(true); return; } setCekUang(false); fn(); };
    foot = <>{sub ? <button className="btn ghost" onClick={() => setSub(sub - 1)} aria-label="Kembali">←</button> : <span />}{sub < 2 ? <button className="btn" onClick={lanjut(() => setSub(sub + 1))}>Lanjut: {SUB1[sub + 1].toLowerCase()} →</button> : <button className="btn" onClick={lanjut(() => (kurangUang.length ? (setCekUang(true), setSub(1)) : go(2)))}>Lanjut: lokasi kantor →</button>}</>;
  } else if (step === 2) {
    body = <>
      <Head t="Di mana Anda bekerja?" info="Langkah 2 · Kantor">{infoKantor}</Head>
      <Search label="Kantor Anda" value={p.kantor} color="#0e5a88" letter="K" onPick={(v) => up({ kantor: v, area: null, pick: null })} onMapPick={() => startPick('kantor')} />
      {!p.kantor && <div className="chips hs" aria-label="Pilihan cepat">{KANTOR_CEPAT.map((k) => <button key={k[0]} onClick={() => up({ kantor: { n: k[0], lon: k[1], lat: k[2] }, area: null, pick: null })}>{k[0]}</button>)}</div>}
      {p.adaP && <Search label="Kantor pasangan" value={p.pasangan} color="#c48a00" letter="P" onPick={(v) => up({ pasangan: v })} onMapPick={() => startPick('pasangan')} />}
    </>;
    foot = <><button className="btn ghost" onClick={() => go(1, 2)} aria-label="Kembali ke profil">←</button><button className="btn" disabled={!canNext} onClick={() => go(3)}>Cari area hunian →</button></>;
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
            {gedung.length > 0 && <details className="gd" open={!!p.pick}><summary>Contoh gedung & lahan di area ini <span className="mut">(opsional, {jumlahContoh})</span></summary>
              {[...gedung.filter((g) => !isLahan(g.c)).slice(0, 5), ...gedung.filter((g) => isLahan(g.c)).slice(0, 3)].map((g) => <button key={g.c.id} className={'res' + (g.c.id === p.pick ? ' on' : '') + (isLahan(g.c) ? ' lhn' : '')} onClick={() => up({ pick: g.c.id === p.pick ? null : g.c.id })} aria-pressed={g.c.id === p.pick}>
                <span><b>{g.c.nama}</b><p className="mut">{ketContoh(g.c)} · {g.c.st[0][0]} {g.c.st[0][2] < 50 ? '(di stasiun)' : g.c.st[0][2] + ' m'} · ±{g.c.unit.toLocaleString('id-ID')} unit</p></span>
                <span className="sc">±{Math.round(g.tr[0].menit)}<small>mnt</small></span></button>)}
            </details>}
            <button className="btn wide" onClick={() => go(4)}>Lihat solusi di {a.nama} →</button>
          </div>}
        </div>
      );
    };
    body = <>
      <Head t="Area hunian untuk Anda" info="Langkah 3 · Area">{info3}</Head>
      <div className="f"><label className="lab" htmlFor="mx">Waktu tempuh maksimal: {p.maxMenit} menit{p.adaP ? ' (Anda & pasangan)' : ''}</label><input id="mx" type="range" min="15" max="90" step="5" value={p.maxMenit} onChange={(e) => up({ maxMenit: +e.target.value })} /></div>
      <div className="row between"><p className="cnt"><b>{cocok.length} dari {areas.length} kecamatan</b> masuk batas waktu</p></div>
      {cocok.length === 0 && <p className="note">Belum ada area dalam {p.maxMenit} menit. Naikkan batas waktu tempuh.</p>}
      {cocok.slice(0, 10).map(areaCard)}
      {ar && !cocok.slice(0, 10).includes(ar) && areaCard(ar)}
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
    const x4plan = <>
      {rek ? <div className="plan">
        <div className="row between"><span className="tag red">Rekomendasi</span></div>
        <h3>Skema {rek.k} · {rek.n}</h3>
        <p>Tipe {tipe} di <b>Kec. {a.nama}</b>, Jakarta {a.kota}{sel ? <> · {isLahan(sel.c) ? 'lahan' : 'gedung'} contoh <b>{sel.c.nama}</b></> : null}</p>
        <div className="kpi">
          <div><b>{rp(hk.total)}</b>per bulan · {pct.toFixed(0)}% penghasilan</div>
          <div><b>±{Math.round(trip.menit)} mnt</b>ke kantor{trip.from?.n ? ` dari St. ${trip.from.n}` : ''}{tripP ? ` · pasangan ±${Math.round(tripP.menit)}` : ''}</div>
          <div><b style={{ color: dJam >= 0 ? 'var(--green)' : 'var(--red)' }}>{dJam >= 0 ? 'Hemat' : 'Tambah'} {Math.abs(dJam).toFixed(0)} jam</b>di jalan per bulan</div>
          <div><b style={{ color: dTot <= 0 ? 'var(--green)' : 'var(--red)' }}>{dTot <= 0 ? '−' : '+'}{rp(Math.abs(dTot))}</b>hunian + transport vs sekarang</div>
        </div>
        <p className="note rinci">Rincian: {rek.milik ? 'cicilan' : 'sewa'} {rp(hk.pokok)} + IPL {rp(hk.ipl)}{hk.lama ? ` + cicilan rumah lama ${rp(hk.lama)}${p.sewaLama ? ' (sudah dikurangi sewa rumah lama)' : ''}` : ''}. {pct > A.rasio ? `Melebihi batas sehat ${A.rasio}% penghasilan.` : `Di bawah batas sehat ${A.rasio}% penghasilan.`}</p>
      </div> : <div className="plan no"><h3>Belum ada skema yang memenuhi syarat</h3><p>{p.inc > A.batasProgram ? `Penghasilan Anda di atas batas program Rp ${A.batasProgram} jt. HUNIKITA diprioritaskan bagi pekerja berpenghasilan menengah.` : 'Lihat syarat tiap skema di bawah.'}</p></div>}
    </>, x4contoh = contoh.length > 0 && <div className="kv contoh4">
      <label className="lab" htmlFor="ctoh">Lokasi contoh <small className="mut">({contoh.length} di Kec. {a.nama})</small></label>
      <div className="cpick">
        <button className="btn ghost sm" onClick={() => geserContoh(-1)} aria-label="Contoh sebelumnya">‹</button>
        <select id="ctoh" value={p.pick || ''} onChange={(e) => up({ pick: e.target.value || null })}>
          <option value="">Tanpa contoh (info area)</option>
          {[['Gedung alih fungsi', false], ['Lahan kosong (bangun baru)', true]].map(([gl, lh]) => { const xs = contoh.filter((g) => isLahan(g.c) === lh); return xs.length > 0 && <optgroup key={gl} label={gl}>
            {xs.map((g) => <option key={g.c.id} value={g.c.id}>{g.c.nama} · ±{Math.round(g.t)} mnt · {isLahan(g.c) ? fmtM2(g.c.luas) : g.c.kep === 'pemerintah' ? 'aset pemerintah' : 'swasta'}</option>)}</optgroup>; })}
        </select>
        <button className="btn ghost sm" onClick={() => geserContoh(1)} aria-label="Contoh berikutnya">›</button>
      </div>
    </div>, x4tipe = <>
      <div className="kv"><span className="lab">Tipe unit</span><div className="seg sm">{[21, 36, 45].map((v) => <button key={v} aria-pressed={tipe === v} onClick={() => up({ tipe: v })}>Tipe {v}</button>)}</div></div>
    </>, x4skm = <>
      <div className="f">
        <div className="skm">{sk.map((s) => <button key={s.k} aria-pressed={rek?.k === s.k} disabled={!s.ok} onClick={() => up({ skema: s.k })}>
          <b>{s.k}. {s.n}</b><strong>{rp(s.biaya + s.ipl)}</strong><small className="mut">{(((s.biaya + s.ipl) / inc) * 100).toFixed(0)}% penghasilan</small><span className={'tag ' + (s.ok ? 'ok' : 'no')}>{s.ok ? 'Memenuhi' : 'Tidak memenuhi'}</span></button>)}</div>
        {(rek || sk[0]) && <><p className="note">{(rek || sk[0]).desc}</p>
          <ul className="cek">{sk.flatMap((s) => (s.k === (rek || sk[0]).k ? s.cek : [])).map(([ok, t], i) => <li key={i} className={ok ? 'y' : 'n'}>{t}</li>)}</ul></>}
      </div>
    </>, x4cmp = <>
      {isMob && rek && <p className="note">Rincian: {rek.milik ? 'cicilan' : 'sewa'} {rp(hk.pokok)} + IPL {rp(hk.ipl)}{hk.lama ? ` + cicilan rumah lama ${rp(hk.lama)}${p.sewaLama ? ' (sudah dikurangi sewa rumah lama)' : ''}` : ''}. {pct > A.rasio ? `Melebihi batas sehat ${A.rasio}% penghasilan.` : `Di bawah batas sehat ${A.rasio}% penghasilan.`}</p>}
      <div>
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
      </div>
    </>, x4ged = <>
      {sel ? <div><h4>{sel.c.nama}</h4>
        {isLahan(sel.c) ? <>
          <p className="note">Lahan {fmtM2(sel.c.luas)} · kepemilikan: {sel.c.kep}. Dibangun baru sebagai rusun: ±{sel.c.unit.toLocaleString('id-ID')} unit{sel.c.unitTetap ? ' (angka rencana dari sumber)' : ` (asumsi KLB ${Number(A.klbLahan).toLocaleString('id-ID')}, efisiensi ${A.efLahan}%, ${A.luasUnitLahan} m²/unit)`}.{sel.c.perkiraan ? ' Titik di peta perkiraan, bukan batas persil.' : ''} {sel.c.catatanData || ''} {sel.c.catatan}</p>
          <p className="note">{sel.c.kurasi ? 'Dipilih tim dari pemberitaan resmi/media arus utama.' : 'Ditandai sebagai lahan belum terbangun (greenfield) oleh kontributor OpenStreetMap — ilustratif, belum diverifikasi; kepemilikan perlu dicek di BPN/ATR.'} Jalur pemerintah: tanah negara/daerah lewat KSP, BGS/BSG atau KPBU; tanah swasta lewat pengadaan atau Bank Tanah; tanah telantar lewat penertiban (PP 20/2021).{' '}
            {(sel.c.sumber || []).map(([l, u], i) => <span key={u}>{i ? ' · ' : 'Sumber: '}<a href={u} target="_blank" rel="noopener noreferrer">{l}</a></span>)}</p>
        </> : <p className="note">{sel.c.kep === 'pemerintah' ? 'Aset pemerintah — dimanfaatkan atau dialihfungsikan tanpa biaya lahan.' : 'Gedung swasta — disewa jangka panjang/dibeli pemerintah, atau lewat KPBU.'} {sel.c.lantai ? sel.c.lantai + ' lantai' : sel.c.kompleks ? 'Kompleks' : '±4 lantai (perkiraan)'} · ±{sel.c.unit} unit. {sel.c.catatan}</p>}
        <div className="plans">{!isLahan(sel.c) && <FloorPlan t={tipe} />}<UnitPlan t={tipe} /></div>
        <div className="facts">{sel.c.st.map((s) => <div key={s[0]}><b>{s[2]} m</b>{s[0]} ({s[1]})</div>)}<div><b>{sel.c.halte500}</b>halte ≤500 m</div>
          {JEN.map((j, i) => <div key={j}><b>{sel.c.sk[i]}</b>{j} ≤1 km</div>)}{['Rumah sakit', 'Puskesmas'].map((j, i) => <div key={j}><b>{sel.c.fk[i]}</b>{j} ≤2 km</div>)}</div>
      </div> : <div>
        <div className="facts"><div><b>{a.st.length || '—'}</b>{a.st.length ? 'stasiun di area' : `stasiun terdekat ${(a.stD / 1000).toFixed(1)} km`}</div><div><b>±{ar.unit.toLocaleString('id-ID')}</b>potensi unit dari {nGed} gedung{nLhn ? ` & ${nLhn} lahan` : ''}</div><div><b>{a.sk[0]}</b>PAUD/TK</div><div><b>{a.sk[1]}</b>SD</div><div><b>{a.fk[0]}</b>rumah sakit</div><div><b>{a.fk[1]}</b>puskesmas</div></div>
        {gedung.length > 0 && <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => go(3)}>Lihat contoh gedung & lahan di area ini</button>}
      </div>}
    </>, x4aks = <>
      <div>
        <ol className="tl">
          <li><b>Daftar minat</b>lewat HUNIKITA: pilih area, tipe, dan skema.</li>
          <li><b>Verifikasi</b>penghasilan, tempat kerja, dan status kepemilikan rumah{rek?.k === 'C' ? ' (cek data FLPP/BP Tapera)' : ''}.</li>
          <li><b>Seleksi unit</b>prioritas jarak ke kantor dan keluarga dengan anak.</li>
          <li><b>{rek?.milik ? 'Akad KPR / perjanjian sewa-beli' : 'Perjanjian sewa'}</b>dengan operator (BUMN/BUMD perumahan).</li>
          <li><b>Serah terima</b>unit setelah {sel && isLahan(sel.c) ? 'pembangunan rusun baru' : 'renovasi alih fungsi'} selesai.</li>
        </ol>
        <span className="lab" style={{ marginTop: 10 }}>Dokumen yang perlu disiapkan</span>
        <ul className="dok">{dok.map((d) => <li key={d}>{d}</li>)}</ul>
      </div>
    </>, x4ok = <>
      {aju.s === 'ok' && <div className="okmsg">Minat tercatat dengan nomor <b>{aju.ref}</b> (simulasi).{' '}
        {fb.s === 'ok' ? <button className="lnk" onClick={reset}>Mulai simulasi baru</button> : <button className="lnk" onClick={() => setAjuOpen(true)}>Lengkapi masukan</button>}</div>}
    </>;
    const SEC4 = {
      skema: ['Skema & syarat', rek ? `${rek.k} · ${rek.n} — bandingkan A, B, C` : 'Lihat syarat tiap skema', x4skm],
      cmp: ['Bandingkan biaya', 'Sekarang vs HUNIKITA vs rumah subsidi pinggiran', x4cmp],
      area: [sel ? (isLahan(sel.c) ? 'Lahan contoh' : 'Gedung contoh') : 'Tentang area', (sel ? sel.c.nama : `Kec. ${a.nama}`) + ' · fasilitas sekitar', x4ged],
      akses: ['Cara mengakses program', `5 tahap · ${dok.length} dokumen`, x4aks],
    };
    body = <>
      {!isMob && <Head t="Solusi hunian Anda" info="Langkah 4 · Solusi">{info4}</Head>}
      {x4plan}{x4contoh}{x4tipe}
      <nav className="menu4" aria-label="Detail solusi">{Object.entries(SEC4).map(([k, [t, d]]) => <button key={k} onClick={() => setSec4(k)}><span><b>{t}</b><small>{d}</small></span><i aria-hidden="true">›</i></button>)}</nav>
      {x4ok}
    </>;
    ajuBtn = aju.s === 'ok' ? (fb.s === 'ok' ? <button className="btn ok" onClick={() => setAjuOpen(true)}>✓ Selesai · {aju.ref}</button> : <button className="btn" onClick={() => setAjuOpen(true)}>Lengkapi masukan →</button>)
      : <button className="btn" onClick={() => setAjuOpen(true)} disabled={!rek}>Ajukan minat (simulasi)</button>;
    // HP: ringkasan → jelajahi lokasi di peta → ajukan minat
    foot = <><button className="btn ghost" onClick={() => go(3)} aria-label="Kembali ke area">←</button>
      {isMob && aju.s !== 'ok' ? <button className="btn" onClick={() => setView4('peta')}>Jelajahi lokasi di peta →</button> : ajuBtn}</>;
    if (sec4 && SEC4[sec4]) popup2 = <Modal title={SEC4[sec4][0]} onClose={() => setSec4(null)}>{SEC4[sec4][2]}</Modal>;
    const hkx = rek ? biayaHunikita(p, rek) : null;
    popup = ajuOpen && rek && <Modal title={aju.s === 'ok' ? 'Pengajuan tercatat' : 'Ajukan minat (simulasi)'} onClose={() => setAjuOpen(false)}>
      {aju.s !== 'ok' ? <>
        <dl className="sum">
          <div><dt>Skema</dt><dd>{rek.k} · {rek.n}</dd></div>
          <div><dt>Area</dt><dd>Kec. {a.nama}, Jakarta {a.kota}</dd></div>
          <div><dt>Unit</dt><dd>Tipe {tipe}{sel ? ` · ${sel.c.nama}` : ''}</dd></div>
          <div><dt>Biaya</dt><dd>{rp(hkx.total)}/bln</dd></div>
        </dl>
        <div className="f"><label className="lab" htmlFor="em">Email <span className="mut">(opsional, agar bisa dihubungi)</span></label>
          <input id="em" type="email" inputMode="email" autoComplete="email" placeholder="nama@contoh.com" maxLength={120} value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} aria-invalid={!emailOk} />
          <span className="note">Dengan mengisi email, Anda setuju dihubungi tim HUNIKITA untuk penelitian ini. Tidak dibagikan ke pihak lain.</span></div>
        {aju.s === 'err' && <p className="errmsg">{aju.msg}</p>}
        <button className="btn wide" onClick={ajukan} disabled={aju.s === 'busy'}>{aju.s === 'busy' ? 'Mengirim…' : 'Kirim pengajuan'}</button>
        <p className="note" style={{ textAlign: 'center' }}>Simulasi: tidak ada pendaftaran sungguhan.</p>
      </> : <>
        <div className="okmsg">Nomor pengajuan <b>{aju.ref}</b> (simulasi). {f.email.trim() && emailOk ? `Kami akan menghubungi ${f.email.trim()}.` : ''} {aju.msg}</div>
        {fb.s === 'ok' ? <>
          <div className="okmsg">{fb.msg}</div>
          <button className="btn wide" onClick={reset}>Mulai simulasi baru</button>
          <button className="btn ghost wide" onClick={() => setAjuOpen(false)}>Tutup</button>
        </> : <div className="fbk">
          <h4>Bantu kami menguji ide ini <span className="mut">· ±1 menit</span></h4>
          <p className="note qprog">{jawab} dari 6 pertanyaan wajib terjawab</p>
          <Tanya n={1} done={!!f.minat} t="Seberapa mau Anda tinggal di gedung kantor yang dialihfungsikan menjadi hunian?">
            <div className="likert">{LIKERT.map((l, i) => <button key={i} type="button" aria-pressed={f.minat === i + 1} onClick={() => setF({ ...f, minat: i + 1 })}><b>{i + 1}</b><small>{l}</small></button>)}</div></Tanya>
          <Tanya n={2} done={!!f.pasokan} t="Bila harus memilih, Anda lebih suka tinggal di mana?">
            <Pilih items={PASOKAN} value={f.pasokan} onPick={(v) => setF({ ...f, pasokan: v })} /></Tanya>
          <Tanya n={3} done={!!f.prioritas} t="Mana yang paling penting bagi Anda?">
            <Pilih items={PRIO.map((k) => [k, k])} value={f.prioritas} onPick={(v) => setF({ ...f, prioritas: v })} /></Tanya>
          <Tanya n={4} done={!!f.maks} t="Berapa biaya hunian per bulan yang sanggup Anda bayar?" hint={`Cicilan/sewa + IPL. Sebagai acuan: rencana HUNIKITA Anda ±${rp(biayaHunikita(p, rek).total)}, ${p.hunian === 'keluarga' ? 'kontribusi' : 'biaya'} sekarang ${rp(p.sewa * 1e6)}.`}>
            <Pilih items={BIAYA} value={f.maks} onPick={(v) => setF({ ...f, maks: v })} /></Tanya>
          <Tanya n={5} done={!!f.khawatir.length && (!f.khawatir.includes('Lainnya') || !!f.khLain.trim())} t="Apa kekhawatiran terbesar Anda?" hint="Boleh pilih lebih dari satu.">
            <Pilih multi items={KH.map((k) => [k, k])} value={f.khawatir} onPick={(k) => setF({ ...f, khawatir: f.khawatir.includes(k) ? f.khawatir.filter((x) => x !== k) : [...f.khawatir, k] })} />
            {f.khawatir.includes('Lainnya') && <input type="text" aria-label="Kekhawatiran lainnya" placeholder="Tulis kekhawatiran Anda" maxLength={200} value={f.khLain} onChange={(e) => setF({ ...f, khLain: e.target.value })} style={{ marginTop: 8 }} />}</Tanya>
          <Tanya n={6} done={!!f.skema} t="Skema mana yang paling Anda pilih?" hint={rek ? `Rekomendasi untuk Anda: ${rek.k} · ${rek.n}.` : ''}>
            <Pilih items={[['A', 'A · Sewa terjangkau'], ['B', 'B · Sewa-beli'], ['C', 'C · Milik bersubsidi'], ['-', 'Belum ada yang cocok']]} value={f.skema} onPick={(v) => setF({ ...f, skema: v })} /></Tanya>
          <details className="qmore"><summary>Komentar & inisial <span className="mut">(opsional)</span></summary>
            <div className="f"><label className="lab" htmlFor="kom">Komentar atau saran</label><textarea id="kom" maxLength={1000} value={f.kom} onChange={(e) => setF({ ...f, kom: e.target.value })} /></div>
            <div className="f"><label className="lab" htmlFor="nm">Inisial</label><input id="nm" type="text" maxLength={20} autoComplete="off" value={f.nama} onChange={(e) => setF({ ...f, nama: e.target.value })} /></div></details>
          <div className="hp" aria-hidden="true"><input tabIndex={-1} value={f.hp} onChange={(e) => setF({ ...f, hp: e.target.value })} /></div>
          {fb.s === 'err' && <p className="errmsg">{fb.msg}</p>}
          <div className="row mfoot"><button className="btn" onClick={kirimMasukan} disabled={fb.s === 'busy'}>{fb.s === 'busy' ? 'Mengirim…' : 'Kirim masukan'}</button></div>
        </div>}
      </>}
    </Modal>;
  }

  return (
    <div className={'stage m-' + mode + ' s' + step} ref={stageEl}>
      <div ref={mapEl} className="map" aria-label="Peta Jakarta" />
      {mode === 'map' && <div className="mtop"><button className="btn ghost sm" onClick={() => go(2)} aria-label="Kembali">←</button><span className="grow">Langkah 3 dari 4 · <b>Area</b></span><Info title="Langkah 3 · Area">{info3}</Info></div>}
      {mode === 'map' && <div className="carousel">
        <div className="cbar"><span className="clab"><b>{cocok.length} area</b><small>durasi maks. ke kantor</small></span>
          <span className="tstep"><button onClick={() => up({ maxMenit: Math.max(15, p.maxMenit - 5) })} aria-label="Kurangi batas waktu">−</button><b>{p.maxMenit} mnt</b><button onClick={() => up({ maxMenit: Math.min(90, p.maxMenit + 5) })} aria-label="Tambah batas waktu">+</button></span>
          <button className="btn ghost sm" onClick={() => setView3('daftar')}>Daftar</button></div>
        <div className="ctrack" ref={trackEl} onScroll={onTrack}>
          {(() => { const list = cocok.slice(0, 10); if (ar && !list.includes(ar)) list.push(ar); return list; })().map((r) => { const on = r.a.id === p.area; return (
            <div key={r.a.id} data-id={r.a.id} className={'ccard' + (on ? ' on' : '')} onClick={() => !on && up({ area: r.a.id, pick: null })}>
              <div className="hd"><span className="n">{rankOf.get(r.a.id)}</span><span className="grow"><b>{r.a.nama}</b> <small className="mut">Jakarta {r.a.kota}</small></span><span className="sc">{r.skor}<small>skor</small></span></div>
              <p>±{Math.round(r.tr[0].menit)} mnt ke kantor{r.tr[1] ? ` · pasangan ±${Math.round(r.tr[1].menit)}` : ''} · {r.a.st.length ? `${r.a.st.length} stasiun` : `stasiun ${(r.a.stD / 1000).toFixed(1)} km`}</p>
              <p className="mut">{on ? (sel ? <>{isLahan(sel.c) ? 'Lahan' : 'Gedung'} contoh: <b>{sel.c.nama}</b></> : gedung.length ? `${jumlahContoh} contoh di peta — ketuk ikonnya` : `Potensi ±${r.unit.toLocaleString('id-ID')} unit`) : `Potensi ±${r.unit.toLocaleString('id-ID')} unit`}</p>
              <button className="btn sm wide" onClick={(e) => { e.stopPropagation(); up({ area: r.a.id }); go(4); }}>Lihat solusi →</button>
            </div>); })}
          {cocok.length === 0 && !ar && <div className="ccard">Belum ada area dalam {p.maxMenit} menit. Ketuk <b>+</b> untuk menaikkan batas waktu tempuh.</div>}
        </div>
      </div>}
      {mode === 'explore' && ar && <>
        <div className="mtop"><button className="btn ghost sm" onClick={() => setView4('ringkas')} aria-label="Kembali ke ringkasan">←</button><span className="grow">Langkah 4 dari 4 · <b>Jelajahi lokasi</b></span>
          <Info title="Jelajahi lokasi"><ul>
            <li>Geser dan perbesar peta untuk melihat lingkungan {sel ? (isLahan(sel.c) ? 'lahan' : 'gedung') + ' contoh' : 'area'}. Ketuk ikon untuk melihat nama tempat.</li>
            <li><b>Pendidikan</b> (cokelat): TK/PAUD, SD, SMP, SMA/SMK. <b>Kesehatan</b> (merah): H = rumah sakit, + = puskesmas, + putih = klinik/dokter. Lingkaran = stasiun, titik abu-abu = halte.</li>
            <li>{sel ? 'Sekolah ≤1 km dan fasilitas kesehatan ≤2 km dari titik contoh (lingkaran putus-putus = 1 km).' : 'Fasilitas di dalam kecamatan. Pilih gedung/lahan contoh di langkah 3 untuk melihat jaraknya.'} Data OpenStreetMap, bisa belum lengkap.</li>
            <li>Ikon kompas mengembalikan peta ke arah utara.</li></ul></Info></div>
        <div className="xcard">
          <div className="hd">{contoh.length > 0 && <button className="xnav" onClick={() => geserContoh(-1)} aria-label="Contoh sebelumnya">‹</button>}<span className="grow"><b>{sel ? sel.c.nama : 'Kec. ' + ar.a.nama}</b> <small className="mut">{sel ? (isLahan(sel.c) ? 'Lahan contoh' : 'Gedung contoh') + ` ${contoh.indexOf(sel) + 1}/${contoh.length}` : 'Jakarta ' + ar.a.kota + (contoh.length ? ` · ${contoh.length} contoh` : '')}</small></span>{contoh.length > 0 && <button className="xnav" onClick={() => geserContoh(1)} aria-label="Contoh berikutnya">›</button>}</div>
          {rek && <p>{rek.k} · {rek.n} · <b>{rp(biayaHunikita(p, rek).total)}</b>/bln · ±{Math.round(trip.menit)} mnt ke kantor</p>}
          <div className="chips hs xchips">
            {[['sekolah', `Sekolah ${SK_KIND.reduce((a, k) => a + (fasN[k] || 0), 0)}`], ['kesehatan', `Kesehatan ${FK_KIND.reduce((a, k) => a + (fasN[k] || 0), 0)}`], ['halte', 'Halte TJ'], ['gedung', 'Gedung'], ['lahan', 'Lahan']].map(([k, l]) =>
              <button key={k} aria-pressed={lay[k]} onClick={() => setLay((x) => ({ ...x, [k]: !x[k] }))}>{l}</button>)}
          </div>
          <div className="row mfoot"><button className="btn ghost" style={{ flex: 'none' }} onClick={() => setView4('ringkas')}>Ringkasan</button>{ajuBtn}</div>
        </div></>}
      <button className="north" ref={northEl} onClick={() => map.current?.easeTo({ bearing: 0, pitch: 0, duration: 500 })} aria-label="Arahkan peta ke utara" title="Arah utara">
        <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 16 12h-8z" fill="#d40000" /><path d="M12 22 8 12h8z" fill="#8b95a5" /></svg></button>
      {picking && <div className="picker" style={{ '--py': py + 'px' }}>
        <div className="ptop">{!(isMob && step === 2) && <button className="btn ghost sm" onClick={() => setPicking(null)}>← Batal</button>}<Search bare label={'Cari kantor ' + (picking === 'kantor' ? 'Anda' : 'pasangan')} onPick={flyPick} /></div>
        <span className="cdot" /><div className="cpin" dangerouslySetInnerHTML={{ __html: pinSvg(picking === 'kantor' ? '#0e5a88' : '#c48a00', picking === 'kantor' ? 'K' : 'P') }} />
        <button className="gps" onClick={gps} aria-label="Gunakan lokasi saya" title="Lokasi saya"><svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4" fill="currentColor" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" strokeWidth="2" /></svg></button>
        <div className="pcard">
          {isMob && step === 2 && <div className="dtop in"><span className="grow">Langkah 2 dari 4 · <b>Kantor{picking === 'pasangan' ? ' pasangan' : ''}</b></span><Info title="Langkah 2 · Kantor">{infoKantor}</Info></div>}
          <small>Lokasi kantor {picking === 'kantor' ? 'Anda' : 'pasangan'}</small>
          <b>{!pk || pk.busy ? 'Mencari nama tempat…' : pk.n}</b>
          {pk && !pk.busy && pk.a && <span className="pk-a">{pk.a}</span>}
          {pk?.err ? <span className="errtxt">{pk.err}</span> : <span className="note">Geser peta sampai pin tepat di kantor{picking === 'kantor' ? ', atau pilih cepat:' : '.'}</span>}
          {isMob && step === 2 && picking === 'kantor' && <div className="chips hs" aria-label="Pilihan cepat">{KANTOR_CEPAT.map((k) => <button key={k[0]} onClick={() => flyPick({ n: k[0], lon: k[1], lat: k[2] })}>{k[0]}</button>)}</div>}
          <div className="row mfoot">
            {isMob && step === 2 && <button className="btn ghost" style={{ flex: 'none' }} onClick={() => (picking === 'pasangan' ? startPick('kantor') : go(1, 2))} aria-label={picking === 'pasangan' ? 'Kembali ke kantor Anda' : 'Kembali ke profil'}>←</button>}
            <button className="btn" disabled={!pk || pk.busy} onClick={confirmPick}>{!(isMob && step === 2) ? 'Pakai lokasi ini' : picking === 'kantor' && p.adaP ? 'Lanjut: kantor pasangan →' : 'Cari area hunian →'}</button></div>
        </div>
      </div>}
      <div className={'legend' + (legend ? ' open' : '')}>
        <button className="ltog" onClick={() => setLegend(!legend)} aria-expanded={legend} aria-label="Keterangan peta">
          <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true"><path d="M10 2 1 6.5 10 11l9-4.5L10 2Zm-6.6 7.7L1 11l9 4.5 9-4.5-2.4-1.3L10 12.6 3.4 9.7Z" fill="currentColor" /></svg></button>
        <div className="lbody">
          {[['MRT', 'MRT', MODA_COL.MRT], ['KRL', 'KRL', MODA_COL.KRL], ['LRT', 'LRT', MODA_COL.LRT], ['gedung', 'Gedung contoh', '#121418', 2], ['lahan', 'Lahan kosong (ilustratif)', '#3d9a39', 'lhn'], ...(step === 4 ? [['sekolah', 'Sekolah', '#8a4f12', 3], ['kesehatan', 'Faskes', '#d40000', 3]] : []), ['halte', 'Halte TransJakarta', '#5b6270']].map(([k, l, c, r]) => (
            <label key={k}><input type="checkbox" checked={lay[k]} onChange={(e) => setLay((x) => ({ ...x, [k]: e.target.checked }))} /><i style={{ background: c, ...(r === 'lhn' ? { transform: 'rotate(45deg) scale(.8)' } : r ? { borderRadius: r } : {}) }} />{l}</label>))}
          <span className="lsw"><i style={{ background: '#0b7a7d', opacity: 0.4, borderRadius: 2 }} />Area cocok</span>
        </div>
      </div>
      <section className="panel" aria-label="Langkah">
        <div className="phead">
          {Steps}
        </div>
        <div className="pbody" ref={bodyEl}>{body}</div>
        <div className="pfoot">{foot}</div>
      </section>
      {popup}{popup2}
    </div>
  );
}
