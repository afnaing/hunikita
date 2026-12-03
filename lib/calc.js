export const JEN = ['TK/PAUD', 'SD', 'SMP', 'SMA/SMK']; // jenis sekolah di data
// Pilihan jenjang anak di profil; idx = indeks jenis sekolah (-1 = batita: dinilai dari puskesmas & RS)
export const ANAK = [
  { k: 'Batita', l: 'Bayi/batita (0–2 th)', idx: -1 },
  { k: 'Balita', l: 'Balita · PAUD/TK (3–6 th)', idx: 0 },
  { k: 'SD', l: 'SD', idx: 1 },
  { k: 'SMP', l: 'SMP', idx: 2 },
  { k: 'SMA/SMK', l: 'SMA/SMK', idx: 3 },
];
export const anakIdx = (k) => (ANAK.find((a) => a.k === k) || ANAK[2]).idx;
export const normAnak = (k) => (k === 'TK/PAUD' ? 'Balita' : ANAK.some((a) => a.k === k) ? k : 'SD');

export function hav(lon1, lat1, lon2, lat2) {
  const R = 6371, t = (x) => (x * Math.PI) / 180;
  const h = Math.sin(t(lat2 - lat1) / 2) ** 2 + Math.cos(t(lat1)) * Math.cos(t(lat2)) * Math.sin(t(lon2 - lon1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const ann = (pv, ratePct, yrs) => { const r = ratePct / 1200, n = yrs * 12; return r ? (pv * r) / (1 - Math.pow(1 + r, -n)) : pv / n; };
export const rp = (v) => (Math.abs(v) >= 1e6 ? 'Rp ' + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt' : 'Rp ' + Math.round(v / 1e3).toLocaleString('id-ID') + ' rb');
const clamp = (v) => Math.max(0, Math.min(1, v));

export const tipeAuto = (p) => (p.anak.length >= 3 ? 45 : p.anak.length >= 1 ? 36 : p.status === 'menikah' ? 36 : 21);
export const hargaKota = (A, kota) => (kota === 'Pusat' ? A.hargaM2Pusat : kota === 'Timur' || kota === 'Utara' ? A.hargaM2TimUta : A.hargaM2);
export const mbrOf = (A, p) => (p.status === 'menikah' ? A.mbrNikah : A.mbrLajang);

/** waktu (menit) & ongkos (Rp, sekali jalan) dari titik rumah ke kantor */
export function perjalanan(A, moda, from, to, stDistM = 400) {
  const km = hav(from.lon, from.lat, to.lon, to.lat) * A.detour;
  if (moda === 'transit') return { menit: A.aksesTransit + stDistM / 75 + (km / A.vTransit) * 60, ongkos: A.ongkosTransitTetap + km * A.ongkosTransitKm, km };
  if (moda === 'motor') return { menit: 5 + (km / A.vMotor) * 60, ongkos: km * A.ongkosMotorKm, km };
  return { menit: 5 + (km / A.vMobil) * 60, ongkos: km * A.ongkosMobilKm, km };
}

/** Skema A/B/C untuk satu profil, tipe unit, dan kota lokasi hunian. */
export function skema(A, p, tipe, kota) {
  const inc = p.inc, mbr = mbrOf(A, p), punya = p.hunian === 'kpr';
  const price = tipe * hargaKota(A, kota) * (1 - A.diskon / 100), inProg = inc <= A.batasProgram, ipl = tipe * A.ipl;
  const sProg = inProg ? `Penghasilan ≤ Rp ${A.batasProgram} jt` : `Penghasilan di atas batas program Rp ${A.batasProgram} jt`;
  const sRumah = punya ? 'Sudah memiliki rumah (KPR) — skema kepemilikan hanya untuk yang belum punya rumah' : 'Belum memiliki rumah';
  return [
    { k: 'A', n: 'Sewa terjangkau', biaya: tipe * A.sewaM2, ipl, ok: inProg, milik: false,
      cek: [[inProg, sProg]],
      desc: 'Sewa jangka panjang dengan tarif di bawah pasar. Tidak menjadi milik. Terbuka juga bagi yang sudah punya rumah jauh dari kantor.' },
    { k: 'B', n: 'Sewa-beli', biaya: ann(price, A.marginB, A.tenorB), ipl, ok: inProg && !punya, milik: true,
      cek: [[inProg, sProg], [!punya, sRumah]],
      desc: `Tanpa uang muka. Cicilan ${A.tenorB} tahun, unit menjadi milik di akhir tenor. Dirancang untuk "missing middle" di atas batas MBR. Harga unit ${rp(price)}.` },
    { k: 'C', n: 'Milik bersubsidi', biaya: ann(price * (1 - A.dpC / 100), A.bungaC, A.tenorC), ipl, ok: inc <= mbr && !punya, milik: true,
      cek: [[inc <= mbr, inc <= mbr ? `Termasuk MBR (≤ Rp ${mbr} jt, ${p.status})` : `Di atas batas MBR Rp ${mbr} jt untuk ${p.status}`], [!punya, sRumah]],
      desc: `KPR FLPP bunga ${A.bungaC}% tetap, uang muka ${A.dpC}% (${rp((price * A.dpC) / 100)}), tenor ${A.tenorC} tahun. Harga unit ${rp(price)}.` },
  ];
}
/** skema yang direkomendasikan: pilihan pengguna bila memenuhi, lalu C → B → A */
export const rekomendasi = (sk, pilih) => sk.find((s) => s.k === pilih && s.ok) || sk.find((s) => s.k === 'C' && s.ok) || sk.find((s) => s.k === 'B' && s.ok) || sk.find((s) => s.ok) || null;

const waktuSkor = (t) => clamp((75 - t) / 60); // penuh bila ≤15 mnt, nol bila ≥75 mnt

/** Perjalanan dari sebuah area (kecamatan) ke satu tujuan: lewat stasiun terbaik di area, atau dari titik acuan. */
export function tripArea(A, moda, a, to) {
  if (moda === 'transit' && a.st.length) {
    let best = null;
    for (const s of a.st) {
      const r = perjalanan(A, 'transit', { lon: s[2], lat: s[3] }, to, 0);
      r.menit += A.aksesHunian; r.from = { lon: s[2], lat: s[3], n: s[0] };
      if (!best || r.menit < best.menit) best = r;
    }
    return best;
  }
  const r = perjalanan(A, moda, { lon: a.anc[0], lat: a.anc[1] }, to, moda === 'transit' ? a.stD : 400);
  r.from = { lon: a.anc[0], lat: a.anc[1] };
  return r;
}

function skorAnak(p, sekolah, fk) {
  if (!p.anak.length) return null;
  return p.anak.reduce((acc, k) => { const i = anakIdx(k); return acc + (i < 0 ? (fk[0] > 0 ? 0.5 : 0) + (fk[1] > 0 ? 0.5 : 0) : clamp(sekolah(i))); }, 0) / p.anak.length;
}

/** Skor kecocokan sebuah area untuk profil pengguna (0–100). */
export function nilaiArea(A, p, a, unitOf) {
  const tr = [tripArea(A, p.moda, a, p.kantor)];
  if (p.adaP && p.pasangan) tr.push(tripArea(A, p.moda, a, p.pasangan));
  const t = tr.reduce((s, x) => s + x.menit, 0) / tr.length, tMax = Math.max(...tr.map((x) => x.menit));
  const unit = a.kand.reduce((s, id) => s + (unitOf(id) || 0), 0);
  let w = 0, s = 0; const add = (wt, v) => { if (v == null) return; w += wt; s += wt * clamp(v); };
  add(50, waktuSkor(t));
  add(15, a.st.length >= 3 ? 1 : a.st.length === 2 ? 0.8 : a.st.length === 1 ? 0.6 : 0.4 - a.stD / 5000);
  add(15, skorAnak(p, (i) => a.sk[i] / 8, a.fk));
  add(10, Math.min(a.fk[0] / 2, 1) * 0.5 + Math.min(a.fk[1] / 3, 1) * 0.5);
  add(10, unit / 1000);
  return { a, tr, t, tMax, unit, skor: Math.round((s / w) * 100) };
}

/** Skor sebuah gedung contoh (opsional) */
export function nilai(A, p, c) {
  const tr = [perjalanan(A, p.moda, c, p.kantor, c.st[0][2])];
  if (p.adaP && p.pasangan) tr.push(perjalanan(A, p.moda, c, p.pasangan, c.st[0][2]));
  const t = tr.reduce((a, b) => a + b.menit, 0) / tr.length;
  let w = 0, s = 0; const add = (wt, v) => { if (v == null) return; w += wt; s += wt * clamp(v); };
  add(45, waktuSkor(t));
  const ds = c.st[0][2]; add(20, (ds <= 400 ? 1 : ds <= 800 ? 0.75 : ds <= 1200 ? 0.5 : 0.25) + (c.halte500 >= 3 ? 0.1 : 0));
  add(20, skorAnak(p, (i) => Math.min(c.sk[i] || 0, 4) / 4, c.fk));
  add(10, (c.fk[0] > 0 ? 0.5 : 0) + (c.fk[1] > 0 ? 0.5 : 0));
  add(5, c.unit / 300);
  return { c, tr, t, skor: Math.round((s / w) * 100) };
}

/** Kondisi sekarang: jarak diturunkan dari waktu tempuh yang diisi pengguna */
export function sekarang(A, p) {
  const v = p.moda === 'transit' ? A.vTransit : p.moda === 'motor' ? A.vMotor : A.vMobil;
  const akses = p.moda === 'transit' ? A.aksesTransit + 6 : 5;
  const km = Math.max(1, ((p.tempuh - akses) / 60) * v);
  const ongkos = p.moda === 'transit' ? A.ongkosTransitTetap + km * A.ongkosTransitKm : km * (p.moda === 'motor' ? A.ongkosMotorKm : A.ongkosMobilKm);
  return { biaya: p.sewa * 1e6, menit: p.tempuh, ongkosBln: ongkos * 2 * A.hariKerja };
}

/** Biaya hunian bulanan bila pindah ke HUNIKITA dengan skema s (termasuk cicilan rumah lama bila punya KPR) */
export function biayaHunikita(p, s) {
  const lama = p.hunian === 'kpr' ? Math.max(0, (p.sewa - (p.sewaLama || 0)) * 1e6) : 0;
  return { pokok: s.biaya, ipl: s.ipl, lama, total: s.biaya + s.ipl + lama };
}

export function pinggiran(A, p, st) {
  const km = hav(st.lon, st.lat, p.kantor.lon, p.kantor.lat) * 1.25;
  const menit = A.feederPinggiran + (km / A.vTransit) * 60 + A.aksesTransit + 8;
  const ongkos = A.ongkosFeederPinggiran + A.ongkosTransitTetap + km * A.ongkosTransitKm;
  const ok = p.inc <= mbrOf(A, p) && p.hunian !== 'kpr';
  return { biaya: ann(A.hargaTapak * (1 - A.dpC / 100), A.bungaC, A.tenorC), menit, ongkosBln: ongkos * 2 * A.hariKerja, ok };
}
