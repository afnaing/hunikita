// Nilai awal asumsi. Bila tab "Asumsi" di Google Sheet terisi, nilai di sana menimpa nilai ini.
export const ASUMSI = [
  // kunci, label, satuan, nilai, sumber
  ['hargaM2', 'Batas harga rusun subsidi Jakarta Selatan & Barat', 'Rp/m²', 14000000, 'Kepmen PKP No. 23/KPTS/M/2026'],
  ['hargaM2Pusat', 'Batas harga rusun subsidi Jakarta Pusat', 'Rp/m²', 14500000, 'Kepmen PKP No. 23/KPTS/M/2026'],
  ['hargaM2TimUta', 'Batas harga rusun subsidi Jakarta Timur & Utara', 'Rp/m²', 13500000, 'Kepmen PKP No. 23/KPTS/M/2026'],
  ['ipl', 'Iuran pengelolaan (IPL) rusun', 'Rp/m²/bulan', 10000, 'Asumsi tim (kisaran IPL rusun sederhana)'],
  ['bungaFlpp', 'Bunga KPR FLPP rusun (Tier 1), tetap', '%/tahun', 6, 'Kepmen PKP No. 1721/KPTS/M/2026; Komite Tapera, Juni 2026'],
  ['tenorFlpp', 'Tenor maksimal KPR FLPP', 'tahun', 40, 'Komite Tapera, Juni 2026 (diterapkan di Hunian Manggarai)'],
  ['dpFlpp', 'Uang muka minimal KPR FLPP', '%', 1, 'Ketentuan FLPP'],
  ['bungaMlt', 'Bunga KPR MLT BPJS Ketenagakerjaan (Tier 2)', '%/tahun', 9.25, 'Asumsi: BI-Rate 6,25% (Des 2026) + 3%; ketentuan maks. BI-Rate + 5%'],
  ['tenorMlt', 'Tenor maksimal KPR MLT', 'tahun', 30, 'BPJS Ketenagakerjaan'],
  ['bungaFix', 'KPR komersial: bunga tetap masa awal', '%/tahun', 7.5, 'Asumsi tim (kisaran promo bank)'],
  ['thFix', 'KPR komersial: lama bunga tetap', 'tahun', 3, 'Asumsi tim'],
  ['bungaFloat', 'KPR komersial: bunga mengambang setelah masa tetap', '%/tahun', 12, 'Bisnis.com, Nov 2026: bank besar 11–13,5%'],
  ['bungaFloatMaks', 'KPR komersial: bunga mengambang tertinggi', '%/tahun', 13.25, 'Bisnis.com, Nov 2026'],
  ['tenorKomersial', 'Tenor maksimal KPR komersial', 'tahun', 30, 'Asumsi tim'],
  ['dpKomersial', 'Uang muka KPR MLT/komersial tanpa bantuan', '%', 10, 'Asumsi tim'],
  ['mbrNikah', 'Batas penghasilan MBR, menikah', 'Rp juta', 14, 'Permen PKP No. 5/2025'],
  ['mbrLajang', 'Batas penghasilan MBR, lajang', 'Rp juta', 12, 'Permen PKP No. 5/2025'],
  ['batasProgram', 'Batas penghasilan program HUNIKITA (Tier 2)', 'Rp juta', 20, 'Segmentasi tim (deck)'],
  ['fpprMaks', 'Batas penghasilan FPPR DKI (uang muka Rp0, KTP DKI)', 'Rp juta', 14.8, 'Pemprov DKI (FPPR); angka dari pemberitaan, belum dicek ke sumber resmi'],
  ['rasio', 'Batas cicilan aman', '% penghasilan', 30, 'Kaidah umum keterjangkauan'],
  ['jalanMaks', 'Jarak maksimal lokasi ke stasiun', 'm', 800, 'Kriteria tim (±10 menit jalan kaki)'],
  ['menitMaks', 'Waktu tempuh maksimal ke kantor (transum)', 'menit', 30, 'Kriteria tim (deck)'],
  ['hargaTapak', 'Harga rumah tapak subsidi (pinggiran)', 'Rp', 185000000, 'Batas harga Jabodetabek, BP Tapera'],
  ['bungaTapak', 'Bunga KPR FLPP rumah tapak', '%/tahun', 5, 'Komite Tapera, Juni 2026'],
  ['detour', 'Faktor belok jalan', '×', 1.35, 'Asumsi'],
  ['vJalan', 'Kecepatan jalan kaki', 'm/menit', 75, 'Asumsi'],
  ['vTransit', 'Kecepatan rata-rata KRL/MRT/LRT', 'km/jam', 30, 'Asumsi'],
  ['aksesTransit', 'Waktu tunggu + jalan di sisi kantor', 'menit', 12, 'Asumsi'],
  ['vMotor', 'Kecepatan rata-rata motor', 'km/jam', 22, 'Asumsi'],
  ['vMobil', 'Kecepatan rata-rata mobil', 'km/jam', 15, 'Asumsi'],
  ['feederPinggiran', 'Ojek/angkot ke stasiun di pinggiran (sekali jalan)', 'menit', 20, 'Asumsi'],
  ['ongkosTransitTetap', 'Ongkos transit tetap per perjalanan', 'Rp', 6000, 'Asumsi (tarif + feeder)'],
  ['ongkosTransitKm', 'Ongkos transit per km', 'Rp/km', 250, 'Asumsi'],
  ['ongkosFeederPinggiran', 'Ongkos ojek ke stasiun pinggiran (sekali jalan)', 'Rp', 12000, 'Asumsi'],
  ['ongkosMotorKm', 'Biaya motor per km (bensin, parkir, perawatan)', 'Rp/km', 400, 'Asumsi'],
  ['ongkosMobilKm', 'Biaya mobil per km (bensin, tol, parkir)', 'Rp/km', 1500, 'Asumsi'],
  ['hariKerja', 'Hari kerja per bulan', 'hari', 22, 'Asumsi'],
  ['klbLahan', 'Koefisien lantai bangunan (KLB) rusun di lahan kosong', '×', 3.5, 'Asumsi tim; KLB tiap zona berbeda (RDTR, Pergub DKI 31/2022)'],
  ['efLahan', 'Efisiensi lantai (ruang unit ÷ luas lantai total)', '%', 70, 'Asumsi tim (sisanya koridor, tangga, fasilitas)'],
  ['luasUnitLahan', 'Luas rata-rata unit untuk menghitung potensi lahan', 'm²', 36, 'Asumsi tim (tipe 36)'],
];
export const A0 = Object.fromEntries(ASUMSI.map((a) => [a[0], a[3]]));

// Kawasan rumah tapak subsidi di pinggiran (pembanding). Koordinat = stasiun KRL terdekat.
export const PINGGIRAN = [
  { id: 'bojonggede', nama: 'Bojonggede, Kab. Bogor', stasiun: 'Bojonggede' },
  { id: 'parungpanjang', nama: 'Parungpanjang, Kab. Bogor', stasiun: 'Parungpanjang' },
  { id: 'cibitung', nama: 'Cibitung, Kab. Bekasi', stasiun: 'Cibitung' },
];

export const KANTOR_CEPAT = [
  ['Kuningan / Rasuna Said', 106.831, -6.22], ['SCBD / Senayan', 106.8095, -6.2255], ['Mega Kuningan', 106.827, -6.23],
  ['Sudirman / Karet', 106.82, -6.212], ['Gatot Subroto / Mampang', 106.823, -6.239], ['Blok M', 106.799, -6.244],
  ['TB Simatupang', 106.817, -6.293], ['Pondok Indah', 106.784, -6.266], ['Kemang', 106.814, -6.262], ['Pancoran', 106.844, -6.247],
];
