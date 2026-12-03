/**
 * HUNIKITA — backend Google Sheet
 * Tab: Tanggapan (jawaban narasumber), Asumsi (angka perhitungan), Kandidat (gedung yang tampil).
 *
 * Pasang:
 * 1. Project Settings > Script Properties > tambah TOKEN = (string acak panjang, sama dengan APPS_SCRIPT_TOKEN di Vercel)
 * 2. Jalankan fungsi setup() sekali dari editor (izinkan akses).
 * 3. Deploy > Manage deployments > Edit > Version: New version > Deploy
 *    (Execute as: Me, Who has access: Anyone). URL /exec tetap sama.
 */

const TAB_TANGGAPAN = 'Tanggapan', TAB_ASUMSI = 'Asumsi', TAB_KANDIDAT = 'Kandidat';
const KOLOM_TANGGAPAN = ['diterima', 'waktu', 'inisial', 'status', 'anak', 'penghasilan_jt', 'sewa_jt', 'tempuh_mnt', 'moda',
  'kantor', 'kantor_pasangan', 'tipe', 'skema_dilihat', 'rekomendasi_1', 'gedung_dilihat', 'biaya_hunikita', 'menit_hunikita',
  'minat', 'skema_pilihan', 'biaya_maks_jt', 'prioritas', 'kekhawatiran', 'komentar', 'id_klien'];

function ss_() { return SpreadsheetApp.getActiveSpreadsheet(); }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
function cekToken_(t) {
  const token = PropertiesService.getScriptProperties().getProperty('TOKEN');
  return token && t === token;
}
function tab_(nama, header) {
  let sh = ss_().getSheetByName(nama);
  if (!sh) { sh = ss_().insertSheet(nama); }
  if (header && sh.getLastRow() === 0) { sh.appendRow(header); sh.setFrozenRows(1); sh.getRange(1, 1, 1, header.length).setFontWeight('bold'); }
  return sh;
}

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!cekToken_(body.token)) return json_({ ok: false, error: 'token' });
    if (body.action !== 'tanggapan') return json_({ ok: false, error: 'action' });
    const d = body.data || {};
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      const sh = tab_(TAB_TANGGAPAN, KOLOM_TANGGAPAN);
      // cegah duplikat bila klien mengirim ulang
      if (d.id_klien) {
        const last = Math.max(sh.getLastRow() - 1, 0);
        if (last) {
          const ids = sh.getRange(2, KOLOM_TANGGAPAN.length, last, 1).getValues().flat();
          if (ids.indexOf(d.id_klien) >= 0) return json_({ ok: true, duplikat: true });
        }
      }
      sh.appendRow(KOLOM_TANGGAPAN.map(function (k) {
        if (k === 'diterima') return new Date();
        const v = d[k] == null ? '' : String(d[k]);
        return /^[=+\-@]/.test(v) ? "'" + v : v; // cegah formula injection
      }));
    } finally { lock.releaseLock(); }
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

function doGet(e) {
  const p = e.parameter || {};
  if (!cekToken_(p.token)) return json_({ ok: false, error: 'token' });
  if (p.action === 'ping') return json_({ ok: true });
  if (p.action !== 'config') return json_({ ok: false, error: 'action' });
  const asumsi = {}, kandidat = {};
  const a = ss_().getSheetByName(TAB_ASUMSI);
  if (a && a.getLastRow() > 1) {
    a.getRange(2, 1, a.getLastRow() - 1, 2).getValues().forEach(function (r) {
      const n = Number(r[1]); if (r[0] && isFinite(n)) asumsi[String(r[0]).trim()] = n;
    });
  }
  const k = ss_().getSheetByName(TAB_KANDIDAT);
  if (k && k.getLastRow() > 1) {
    const v = k.getDataRange().getValues(), h = v[0].map(String);
    const iId = h.indexOf('id'), iT = h.indexOf('tampil'), iN = h.indexOf('nama_tampil'), iC = h.indexOf('catatan');
    v.slice(1).forEach(function (r) {
      if (!r[iId]) return;
      kandidat[r[iId]] = { tampil: String(r[iT]).toLowerCase() === 'ya', nama: iN >= 0 ? String(r[iN] || '') : '', catatan: iC >= 0 ? String(r[iC] || '') : '' };
    });
  }
  return json_({ ok: true, asumsi: asumsi, kandidat: kandidat });
}

/** Jalankan sekali dari editor: membuat tab dan mengisi tab Asumsi dengan nilai awal. */
function setup() {
  tab_(TAB_TANGGAPAN, KOLOM_TANGGAPAN);
  const a = tab_(TAB_ASUMSI, ['kunci', 'nilai', 'label', 'satuan', 'sumber']);
  if (a.getLastRow() <= 1) {
    const rows = ASUMSI_AWAL.map(function (r) { return [r[0], r[3], r[1], r[2], r[4]]; });
    a.getRange(2, 1, rows.length, 5).setValues(rows);
    a.autoResizeColumns(1, 5);
  }
  tab_(TAB_KANDIDAT, ['id', 'tampil', 'nama_tampil', 'nama', 'kep', 'kota', 'kec', 'kel', 'lantai', 'tapak', 'unit', 'stasiun_terdekat', 'jarak_stasiun_m', 'lon', 'lat', 'catatan']);
}

const ASUMSI_AWAL = [
 [
  "hargaM2",
  "Batas harga rusun subsidi Jakarta Selatan",
  "Rp/m²",
  14000000,
  "Kepmen PKP No. 23/KPTS/M/2026"
 ],
 [
  "diskon",
  "Diskon harga HUNIKITA karena tanpa biaya lahan",
  "%",
  25,
  "Asumsi tim"
 ],
 [
  "sewaM2",
  "Tarif sewa HUNIKITA",
  "Rp/m²/bulan",
  60000,
  "Asumsi tim (±60% sewa pasar Jaksel)"
 ],
 [
  "dpC",
  "Uang muka Skema C",
  "%",
  1,
  "FLPP"
 ],
 [
  "bungaC",
  "Bunga Skema C (KPR FLPP rusun)",
  "%/tahun",
  5,
  "FLPP; sebagian sumber menyebut 6% untuk rusun — cek ulang"
 ],
 [
  "tenorC",
  "Tenor Skema C",
  "tahun",
  20,
  "Asumsi (FLPP bisa lebih panjang)"
 ],
 [
  "marginB",
  "Margin Skema B (sewa-beli)",
  "%/tahun",
  7,
  "Asumsi tim"
 ],
 [
  "tenorB",
  "Tenor Skema B",
  "tahun",
  25,
  "Asumsi tim"
 ],
 [
  "mbrNikah",
  "Batas penghasilan MBR, menikah",
  "Rp juta",
  14,
  "Permen PKP No. 5/2025"
 ],
 [
  "mbrLajang",
  "Batas penghasilan MBR, lajang",
  "Rp juta",
  12,
  "Permen PKP No. 5/2025"
 ],
 [
  "batasProgram",
  "Batas penghasilan program HUNIKITA",
  "Rp juta",
  20,
  "Asumsi tim"
 ],
 [
  "rasio",
  "Batas biaya hunian sehat",
  "% penghasilan",
  30,
  "Kaidah umum keterjangkauan"
 ],
 [
  "hargaTapak",
  "Harga rumah tapak subsidi (pinggiran)",
  "Rp",
  185000000,
  "Batas harga Jabodetabek, BP Tapera"
 ],
 [
  "detour",
  "Faktor belok jalan",
  "×",
  1.35,
  "Asumsi"
 ],
 [
  "vTransit",
  "Kecepatan rata-rata KRL/MRT/LRT",
  "km/jam",
  30,
  "Asumsi"
 ],
 [
  "aksesTransit",
  "Waktu tunggu + jalan di sisi kantor",
  "menit",
  12,
  "Asumsi"
 ],
 [
  "vMotor",
  "Kecepatan rata-rata motor",
  "km/jam",
  22,
  "Asumsi"
 ],
 [
  "vMobil",
  "Kecepatan rata-rata mobil",
  "km/jam",
  15,
  "Asumsi"
 ],
 [
  "feederPinggiran",
  "Ojek/angkot ke stasiun di pinggiran (sekali jalan)",
  "menit",
  20,
  "Asumsi"
 ],
 [
  "ongkosTransitTetap",
  "Ongkos transit tetap per perjalanan",
  "Rp",
  6000,
  "Asumsi (tarif + feeder)"
 ],
 [
  "ongkosTransitKm",
  "Ongkos transit per km",
  "Rp/km",
  250,
  "Asumsi"
 ],
 [
  "ongkosFeederPinggiran",
  "Ongkos ojek ke stasiun pinggiran (sekali jalan)",
  "Rp",
  12000,
  "Asumsi"
 ],
 [
  "ongkosMotorKm",
  "Biaya motor per km (bensin, parkir, perawatan)",
  "Rp/km",
  400,
  "Asumsi"
 ],
 [
  "ongkosMobilKm",
  "Biaya mobil per km (bensin, tol, parkir)",
  "Rp/km",
  1500,
  "Asumsi"
 ],
 [
  "hariKerja",
  "Hari kerja per bulan",
  "hari",
  22,
  "Asumsi"
 ]
];
