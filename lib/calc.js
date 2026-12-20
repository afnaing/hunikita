export const JEN = ['TK/PAUD', 'SD', 'SMP', 'SMA/SMK']; // jenis sekolah di data
// Pilihan jenjang anak di profil (opsional; dipakai menampilkan fasilitas di sekitar lokasi)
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
/** cicilan anuitas per bulan */
export const ann = (pv, ratePct, yrs) => { const r = ratePct / 1200, n = Math.round(yrs * 12); return r ? (pv * r) / (1 - Math.pow(1 + r, -n)) : pv / n; };
export const rp = (v) => (Math.abs(v) >= 1e6 ? 'Rp ' + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt' : 'Rp ' + Math.round(v / 1e3).toLocaleString('id-ID') + ' rb');
export const rpPenuh = (v) => 'Rp ' + Math.round(v).toLocaleString('id-ID');

export const tipeAuto = (p) => (p.anak.length >= 3 ? 45 : p.status === 'menikah' || p.anak.length ? 36 : 21);
export const hargaKota = (A, kota) => (kota === 'Pusat' ? A.hargaM2Pusat : kota === 'Timur' || kota === 'Utara' ? A.hargaM2TimUta : A.hargaM2);
export const mbrOf = (A, p) => (p.status === 'menikah' ? A.mbrNikah : A.mbrLajang);

/** waktu (menit) & ongkos (Rp, sekali jalan) dari titik rumah ke kantor */
export function perjalanan(A, moda, from, to, stDistM = 400) {
  const km = hav(from.lon, from.lat, to.lon, to.lat) * A.detour;
  if (moda === 'transit') return { menit: A.aksesTransit + stDistM / A.vJalan + (km / A.vTransit) * 60, ongkos: A.ongkosTransitTetap + km * A.ongkosTransitKm, km };
  if (moda === 'motor') return { menit: 5 + (km / A.vMotor) * 60, ongkos: km * A.ongkosMotorKm, km };
  return { menit: 5 + (km / A.vMobil) * 60, ongkos: km * A.ongkosMobilKm, km };
}

/**
 * Kelayakan (deck 20 Des): rumah pertama; Tier 1 = penghasilan ≤ batas MBR → KPR FLPP rusun;
 * Tier 2 = di atas batas MBR s.d. batas program → KPR MLT BPJS TK (peserta) atau KPR komersial.
 */
export function kelayakan(A, p) {
  const mbr = mbrOf(A, p), punya = p.punya === 'ya' || p.hunian === 'milik';
  const syarat = [
    [!punya, punya ? 'Sudah memiliki rumah — HUNIKITA untuk rumah pertama' : 'Belum memiliki rumah (rumah pertama)'],
    [p.inc <= A.batasProgram, p.inc <= A.batasProgram ? `Penghasilan ≤ Rp ${A.batasProgram} jt (batas program)` : `Penghasilan di atas batas program Rp ${A.batasProgram} jt`],
  ];
  const tier = punya || p.inc > A.batasProgram ? null : p.inc <= mbr ? 1 : 2;
  syarat.push(tier === 1 ? [true, `Termasuk MBR (≤ Rp ${mbr} jt, ${p.status}) → KPR FLPP rusun`] : [tier === 2, `Di atas batas MBR Rp ${mbr} jt (${p.status}) → KPR MLT/komersial, tanpa dana APBN`]);
  const dpBantu = p.bpjs === 'ya' ? 'PUMP BPJS TK' : p.ktpDki === 'ya' && p.inc <= A.fpprMaks ? 'FPPR DKI' : null;
  return { tier, mbr, punya, syarat, dpBantu, ok: !!tier };
}

/** Pilihan kredit sesuai tier. Tier 2: MLT hanya untuk peserta BPJS TK. */
export function opsiKpr(A, p, tier) {
  if (tier === 1 || !tier) return [{ k: 'flpp', n: 'KPR FLPP rusun', bunga: A.bungaFlpp, tetap: true, tenorMaks: A.tenorFlpp, dp: A.dpFlpp, ket: `Bunga ${A.bungaFlpp}% tetap sampai lunas`, ok: tier === 1 }];
  return [
    { k: 'mlt', n: 'KPR MLT BPJS Ketenagakerjaan', bunga: A.bungaMlt, tetap: false, tenorMaks: A.tenorMlt, dp: A.dpKomersial, ket: `±${A.bungaMlt}% (BI-Rate + selisih bank, maks. +5%)`, ok: p.bpjs === 'ya' },
    { k: 'kom', n: 'KPR komersial', bunga: A.bungaFix, tetap: false, tenorMaks: A.tenorKomersial, dp: A.dpKomersial, ket: `${A.bungaFix}% tetap ${A.thFix} tahun, lalu mengambang ±${A.bungaFloat}%`, ok: true, float: true },
  ];
}

/**
 * Simulasi cicilan unit rusun: harga = luas × batas harga per m² (harga unit tanpa tanah).
 * Uang muka Rp0 bila dibantu (PUMP BPJS TK / FPPR DKI); bantuan itu pinjaman terpisah, tidak dihitung di sini.
 */
export function simulasi(A, p, tipe, kota, kpr, tenor, dpBantu) {
  const harga = tipe * hargaKota(A, kota), dp = dpBantu ? 0 : (harga * kpr.dp) / 100, pokok = harga - dp, n = Math.min(tenor, kpr.tenorMaks);
  const ipl = tipe * A.ipl;
  let cicilan = ann(pokok, kpr.bunga, n), setelah = null;
  if (kpr.float) setelah = sisaCicilan(pokok, kpr.bunga, A.thFix, A.bungaFloat, n); // setelah masa bunga tetap
  return { harga, dp, pokok, tenor: n, cicilan, setelah, ipl, total: cicilan + ipl };
}
/** cicilan setelah masa bunga tetap berakhir dan bunga berubah ke `r2` */
export function sisaCicilan(pokok, r1, th1, r2, n) {
  if (th1 >= n) return ann(pokok, r1, n);
  const c = ann(pokok, r1, n), r = r1 / 1200, k = th1 * 12;
  const sisa = pokok * Math.pow(1 + r, k) - (c * (Math.pow(1 + r, k) - 1)) / r;
  return ann(sisa, r2, n - th1);
}
/** Pembanding: KPR biasa dengan pokok & tenor sama — bunga tetap awal lalu mengambang (kisaran bank besar). */
export function bandingMengambang(A, pokok, n) {
  return { awal: ann(pokok, A.bungaFix, n), naik: sisaCicilan(pokok, A.bungaFix, A.thFix, A.bungaFloat, n), naikMaks: sisaCicilan(pokok, A.bungaFix, A.thFix, A.bungaFloatMaks, n) };
}

/** Lokasi HUNIKITA: kandidat gedung/lahan ≤ jalanMaks dari stasiun; waktu ke kantor dengan transportasi umum. */
export function nilaiLokasi(A, p, c) {
  const st = c.st[0], jalanM = st[2];
  const tr = [perjalanan(A, 'transit', c, p.kantor, jalanM)];
  if (p.adaP && p.pasangan) tr.push(perjalanan(A, 'transit', c, p.pasangan, jalanM));
  return { c, tr, t: tr[0].menit, tMax: Math.max(...tr.map((x) => x.menit)), jalanM, jalanMnt: Math.max(1, Math.round(jalanM / A.vJalan)), st };
}

/** Kondisi sekarang: jarak diturunkan dari waktu tempuh yang diisi pengguna */
export function sekarang(A, p) {
  const v = p.moda === 'transit' ? A.vTransit : p.moda === 'motor' ? A.vMotor : A.vMobil;
  const akses = p.moda === 'transit' ? A.aksesTransit + 6 : 5;
  const km = Math.max(1, (((p.tempuh || 0) - akses) / 60) * v);
  const ongkos = p.moda === 'transit' ? A.ongkosTransitTetap + km * A.ongkosTransitKm : km * (p.moda === 'motor' ? A.ongkosMotorKm : A.ongkosMobilKm);
  return { biaya: (p.sewa || 0) * 1e6, menit: p.tempuh || 0, ongkosBln: ongkos * 2 * A.hariKerja };
}

/** Pembanding rumah tapak subsidi di pinggiran (naik KRL ke kantor) */
export function pinggiran(A, p, st) {
  const km = hav(st.lon, st.lat, p.kantor.lon, p.kantor.lat) * 1.25;
  const menit = A.feederPinggiran + (km / A.vTransit) * 60 + A.aksesTransit + 8;
  const ongkos = A.ongkosFeederPinggiran + A.ongkosTransitTetap + km * A.ongkosTransitKm;
  const ok = p.inc <= mbrOf(A, p) && p.punya !== 'ya' && p.hunian !== 'milik';
  return { biaya: ann(A.hargaTapak * (1 - A.dpFlpp / 100), A.bungaTapak, A.tenorFlpp), menit, ongkosBln: ongkos * 2 * A.hariKerja, ok };
}
