/**
 * HUNIKITA — backend Google Sheet
 * Tab: Tanggapan (pengajuan minat & masukan), Asumsi (angka perhitungan), Kandidat (gedung yang tampil).
 *
 * Pasang / perbarui:
 * 1. Tempel seluruh file ini ke Code.gs, simpan.
 * 2. Project Settings > Script Properties > TOKEN = (sama dengan APPS_SCRIPT_TOKEN di Vercel).
 * 3. Jalankan fungsi setup() sekali dari editor (aman diulang: hanya menambah yang belum ada).
 * 4. Deploy > Manage deployments > Edit > Version: New version > Deploy
 *    (Execute as: Me, Who has access: Anyone). URL /exec tetap sama.
 *
 * Kolom tab Tanggapan mengikuti data yang dikirim: kolom baru ditambahkan otomatis di kanan.
 * Satu sesi narasumber = satu baris (kunci id_klien); kiriman berikutnya memperbarui baris yang sama.
 */

const TAB_TANGGAPAN = 'Tanggapan', TAB_ASUMSI = 'Asumsi', TAB_KANDIDAT = 'Kandidat';
const KOLOM_AWAL = ['diterima', 'diperbarui', 'id_klien', 'waktu', 'ref', 'diajukan', 'inisial', 'status', 'anak', 'penghasilan_jt',
  'punya_rumah', 'bpjs_tk', 'ktp_dki', 'hunian_sekarang', 'biaya_sekarang_jt', 'tempuh_mnt', 'moda', 'kantor',
  'kantor_pasangan', 'maks_menit', 'lokasi_cocok', 'lokasi_dipilih', 'lokasi_nama', 'jenis_lokasi', 'stasiun',
  'jalan_kaki_mnt', 'menit_hunikita', 'tier', 'kpr', 'tipe', 'harga_unit_jt', 'uang_muka', 'bunga', 'tenor_th', 'cicilan',
  'persen_penghasilan', 'ketentuan_setuju', 'perusahaan', 'minat', 'pilihan_pasokan', 'paham_cicilan', 'prioritas',
  'biaya_maks_jt', 'pra_pesan', 'kekhawatiran', 'komentar'];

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
function aman_(v) { v = v == null ? '' : String(v); return /^[=+\-@]/.test(v) ? "'" + v : v; } // cegah formula injection

function doPost(e) {
  try {
    const body = JSON.parse(e.postData.contents);
    if (!cekToken_(body.token)) return json_({ ok: false, error: 'token' });
    if (body.action !== 'tanggapan') return json_({ ok: false, error: 'action' });
    const d = body.data || {};
    if (!d.id_klien) return json_({ ok: false, error: 'id_klien' });
    const lock = LockService.getScriptLock(); lock.waitLock(10000);
    try {
      const sh = tab_(TAB_TANGGAPAN, KOLOM_AWAL);
      let head = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
      // tambahkan kolom yang belum ada
      const baru = ['diterima', 'diperbarui'].concat(Object.keys(d)).filter(function (k, i, a) { return a.indexOf(k) === i && head.indexOf(k) < 0; });
      if (baru.length) { sh.getRange(1, head.length + 1, 1, baru.length).setValues([baru]).setFontWeight('bold'); head = head.concat(baru); }
      const iId = head.indexOf('id_klien'), n = sh.getLastRow() - 1;
      let row = -1;
      if (n > 0) { const ids = sh.getRange(2, iId + 1, n, 1).getValues().flat().map(String); row = ids.lastIndexOf(String(d.id_klien)); }
      if (row >= 0) {
        // perbarui baris yang sama (hanya nilai yang dikirim)
        const r = row + 2, vals = sh.getRange(r, 1, 1, head.length).getValues()[0];
        head.forEach(function (k, i) { if (k === 'diperbarui') vals[i] = new Date(); else if (k !== 'diterima' && d[k] != null && d[k] !== '') vals[i] = aman_(d[k]); });
        sh.getRange(r, 1, 1, head.length).setValues([vals]);
        return json_({ ok: true, diperbarui: true });
      }
      sh.appendRow(head.map(function (k) { return k === 'diterima' ? new Date() : k === 'diperbarui' ? '' : aman_(d[k]); }));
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
      const n = Number(r[1]); if (r[0] && r[1] !== '' && isFinite(n)) asumsi[String(r[0]).trim()] = n;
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

/** Jalankan dari editor. Membuat tab yang belum ada dan menambahkan baris asumsi yang belum ada (nilai lama tidak diubah). */
function setup() {
  tab_(TAB_TANGGAPAN, KOLOM_AWAL);
  const a = tab_(TAB_ASUMSI, ['kunci', 'nilai', 'label', 'satuan', 'sumber']);
  const ada = a.getLastRow() > 1 ? a.getRange(2, 1, a.getLastRow() - 1, 1).getValues().flat().map(String) : [];
  const rows = ASUMSI_AWAL.filter(function (r) { return ada.indexOf(r[0]) < 0; }).map(function (r) { return [r[0], r[3], r[1], r[2], r[4]]; });
  if (rows.length) { a.getRange(a.getLastRow() + 1, 1, rows.length, 5).setValues(rows); a.autoResizeColumns(1, 5); }
  tab_(TAB_KANDIDAT, ['id', 'tampil', 'nama_tampil', 'nama', 'kep', 'kota', 'kec', 'kel', 'lantai', 'tapak', 'unit', 'stasiun_terdekat', 'jarak_stasiun_m', 'lon', 'lat', 'catatan']);
  Logger.log('Asumsi ditambahkan: ' + rows.length);
}

const ASUMSI_AWAL = [
 ["hargaM2","Batas harga rusun subsidi Jakarta Selatan & Barat","Rp/m²",14000000,"Kepmen PKP No. 23/KPTS/M/2026"],
 ["hargaM2Pusat","Batas harga rusun subsidi Jakarta Pusat","Rp/m²",14500000,"Kepmen PKP No. 23/KPTS/M/2026"],
 ["hargaM2TimUta","Batas harga rusun subsidi Jakarta Timur & Utara","Rp/m²",13500000,"Kepmen PKP No. 23/KPTS/M/2026"],
 ["ipl","Iuran pengelolaan (IPL) rusun","Rp/m²/bulan",10000,"Asumsi tim (kisaran IPL rusun sederhana)"],
 ["bungaFlpp","Bunga KPR FLPP rusun (Tier 1), tetap","%/tahun",6,"Kepmen PKP No. 1721/KPTS/M/2026; Komite Tapera, Juni 2026"],
 ["tenorFlpp","Tenor maksimal KPR FLPP","tahun",40,"Komite Tapera, Juni 2026 (diterapkan di Hunian Manggarai)"],
 ["dpFlpp","Uang muka minimal KPR FLPP","%",1,"Ketentuan FLPP"],
 ["bungaMlt","Bunga KPR MLT BPJS Ketenagakerjaan (Tier 2)","%/tahun",9.25,"Asumsi: BI-Rate 6,25% (Des 2026) + 3%; ketentuan maks. BI-Rate + 5%"],
 ["tenorMlt","Tenor maksimal KPR MLT","tahun",30,"BPJS Ketenagakerjaan"],
 ["bungaFix","KPR komersial: bunga tetap masa awal","%/tahun",7.5,"Asumsi tim (kisaran promo bank)"],
 ["thFix","KPR komersial: lama bunga tetap","tahun",3,"Asumsi tim"],
 ["bungaFloat","KPR komersial: bunga mengambang setelah masa tetap","%/tahun",12,"Bisnis.com, Nov 2026: bank besar 11–13,5%"],
 ["bungaFloatMaks","KPR komersial: bunga mengambang tertinggi","%/tahun",13.25,"Bisnis.com, Nov 2026"],
 ["tenorKomersial","Tenor maksimal KPR komersial","tahun",30,"Asumsi tim"],
 ["dpKomersial","Uang muka KPR MLT/komersial tanpa bantuan","%",10,"Asumsi tim"],
 ["mbrNikah","Batas penghasilan MBR, menikah","Rp juta",14,"Permen PKP No. 5/2025"],
 ["mbrLajang","Batas penghasilan MBR, lajang","Rp juta",12,"Permen PKP No. 5/2025"],
 ["batasProgram","Batas penghasilan program HUNIKITA (Tier 2)","Rp juta",20,"Segmentasi tim (deck)"],
 ["fpprMaks","Batas penghasilan FPPR DKI (uang muka Rp0, KTP DKI)","Rp juta",14.8,"Pemprov DKI (FPPR); angka dari pemberitaan, belum dicek ke sumber resmi"],
 ["rasio","Batas cicilan aman","% penghasilan",30,"Kaidah umum keterjangkauan"],
 ["jalanMaks","Jarak maksimal lokasi ke stasiun","m",800,"Kriteria tim (±10 menit jalan kaki)"],
 ["menitMaks","Waktu tempuh maksimal ke kantor (transum)","menit",30,"Kriteria tim (deck)"],
 ["hargaTapak","Harga rumah tapak subsidi (pinggiran)","Rp",185000000,"Batas harga Jabodetabek, BP Tapera"],
 ["bungaTapak","Bunga KPR FLPP rumah tapak","%/tahun",5,"Komite Tapera, Juni 2026"],
 ["detour","Faktor belok jalan","×",1.35,"Asumsi"],
 ["vJalan","Kecepatan jalan kaki","m/menit",75,"Asumsi"],
 ["vTransit","Kecepatan rata-rata KRL/MRT/LRT","km/jam",30,"Asumsi"],
 ["aksesTransit","Waktu tunggu + jalan di sisi kantor","menit",12,"Asumsi"],
 ["vMotor","Kecepatan rata-rata motor","km/jam",22,"Asumsi"],
 ["vMobil","Kecepatan rata-rata mobil","km/jam",15,"Asumsi"],
 ["feederPinggiran","Ojek/angkot ke stasiun di pinggiran (sekali jalan)","menit",20,"Asumsi"],
 ["ongkosTransitTetap","Ongkos transit tetap per perjalanan","Rp",6000,"Asumsi (tarif + feeder)"],
 ["ongkosTransitKm","Ongkos transit per km","Rp/km",250,"Asumsi"],
 ["ongkosFeederPinggiran","Ongkos ojek ke stasiun pinggiran (sekali jalan)","Rp",12000,"Asumsi"],
 ["ongkosMotorKm","Biaya motor per km (bensin, parkir, perawatan)","Rp/km",400,"Asumsi"],
 ["ongkosMobilKm","Biaya mobil per km (bensin, tol, parkir)","Rp/km",1500,"Asumsi"],
 ["hariKerja","Hari kerja per bulan","hari",22,"Asumsi"],
 ["klbLahan","Koefisien lantai bangunan (KLB) rusun di lahan kosong","×",3.5,"Asumsi tim; KLB tiap zona berbeda (RDTR, Pergub DKI 31/2022)"],
 ["efLahan","Efisiensi lantai (ruang unit ÷ luas lantai total)","%",70,"Asumsi tim (sisanya koridor, tangga, fasilitas)"],
 ["luasUnitLahan","Luas rata-rata unit untuk menghitung potensi lahan","m²",36,"Asumsi tim (tipe 36)"]
];
