export const JEN = ['TK/PAUD', 'SD', 'SMP', 'SMA/SMK'];

export function hav(lon1, lat1, lon2, lat2) {
  const R = 6371, t = (x) => (x * Math.PI) / 180;
  const h = Math.sin(t(lat2 - lat1) / 2) ** 2 + Math.cos(t(lat1)) * Math.cos(t(lat2)) * Math.sin(t(lon2 - lon1) / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
export const ann = (pv, ratePct, yrs) => { const r = ratePct / 1200, n = yrs * 12; return r ? (pv * r) / (1 - Math.pow(1 + r, -n)) : pv / n; };
export const rp = (v) => (Math.abs(v) >= 1e6 ? 'Rp ' + (v / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 2 }) + ' jt' : 'Rp ' + Math.round(v / 1e3).toLocaleString('id-ID') + ' rb');

export const tipeAuto = (p) => (p.anak.length >= 3 ? 45 : p.anak.length >= 1 ? 36 : p.status === 'menikah' ? 36 : 21);

/** waktu (menit) & ongkos (Rp, sekali jalan) dari titik rumah ke kantor */
export function perjalanan(A, moda, from, to, stDistM = 400) {
  const km = hav(from.lon, from.lat, to.lon, to.lat) * A.detour;
  if (moda === 'transit') return { menit: A.aksesTransit + stDistM / 75 + (km / A.vTransit) * 60, ongkos: A.ongkosTransitTetap + km * A.ongkosTransitKm, km };
  if (moda === 'motor') return { menit: 5 + (km / A.vMotor) * 60, ongkos: km * A.ongkosMotorKm, km };
  return { menit: 5 + (km / A.vMobil) * 60, ongkos: km * A.ongkosMobilKm, km };
}

export function skema(A, p, tipe) {
  const inc = p.inc, mbr = p.status === 'menikah' ? A.mbrNikah : A.mbrLajang;
  const price = tipe * A.hargaM2 * (1 - A.diskon / 100), inProg = inc <= A.batasProgram;
  return [
    { k: 'A', n: 'Sewa terjangkau', biaya: tipe * A.sewaM2, ok: inProg, milik: false,
      syarat: inProg ? `Terbuka untuk penghasilan sampai Rp ${A.batasProgram} jt` : `Di atas batas program (Rp ${A.batasProgram} jt)`,
      desc: 'Sewa jangka panjang, tarif per m² dipatok di bawah pasar. Tidak menjadi milik.' },
    { k: 'B', n: 'Sewa-beli', biaya: ann(price, A.marginB, A.tenorB), ok: inProg, milik: true,
      syarat: inProg ? (inc > mbr ? 'Dirancang untuk Anda yang di atas batas MBR' : 'Terbuka juga untuk MBR') : 'Di atas batas program',
      desc: `Tanpa uang muka. Cicilan ${A.tenorB} tahun, unit menjadi milik di akhir tenor. Harga unit ${rp(price)}.` },
    { k: 'C', n: 'Milik bersubsidi', biaya: ann(price * (1 - A.dpC / 100), A.bungaC, A.tenorC), ok: inc <= mbr, milik: true,
      syarat: inc <= mbr ? `Memenuhi batas MBR (≤ Rp ${mbr} jt, ${p.status})` : `Di atas batas MBR Rp ${mbr} jt untuk ${p.status}`,
      desc: `KPR FLPP bunga ${A.bungaC}% tetap, uang muka ${A.dpC}% (${rp((price * A.dpC) / 100)}), tenor ${A.tenorC} tahun. Harga unit ${rp(price)}.` },
  ];
}

export function nilai(A, p, c) {
  const tr = [perjalanan(A, p.moda, c, p.kantor, c.st[0][2])];
  if (p.adaP && p.pasangan) tr.push(perjalanan(A, p.moda, c, p.pasangan, c.st[0][2]));
  const t = tr.reduce((a, b) => a + b.menit, 0) / tr.length;
  let w = 0, s = 0; const add = (wt, v) => { w += wt; s += wt * Math.max(0, Math.min(1, v)); };
  add(45, (60 - t) / 45);
  const ds = c.st[0][2]; add(20, (ds <= 400 ? 1 : ds <= 800 ? 0.75 : ds <= 1200 ? 0.5 : 0.25) + (c.halte500 >= 3 ? 0.1 : 0));
  if (p.anak.length) add(20, p.anak.reduce((a, j) => a + Math.min(c.sk[JEN.indexOf(j)] || 0, 4) / 4, 0) / p.anak.length);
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

export function pinggiran(A, p, st) {
  const km = hav(st.lon, st.lat, p.kantor.lon, p.kantor.lat) * 1.25;
  const menit = A.feederPinggiran + (km / A.vTransit) * 60 + A.aksesTransit + 8;
  const ongkos = A.ongkosFeederPinggiran + A.ongkosTransitTetap + km * A.ongkosTransitKm;
  const mbr = p.status === 'menikah' ? A.mbrNikah : A.mbrLajang;
  return { biaya: ann(A.hargaTapak * 0.99, 5, 20), menit, ongkosBln: ongkos * 2 * A.hariKerja, ok: p.inc <= mbr };
}
