// Nilai awal asumsi. Bila tab "Asumsi" di Google Sheet terisi, nilai di sana menimpa nilai ini.
export const ASUMSI = [
  // kunci, label, satuan, nilai, sumber
  ['hargaM2', 'Batas harga rusun subsidi Jakarta Selatan & Barat', 'Rp/m²', 14000000, 'Kepmen PKP No. 23/KPTS/M/2026'],
  ['hargaM2Pusat', 'Batas harga rusun subsidi Jakarta Pusat', 'Rp/m²', 14500000, 'Kepmen PKP No. 23/KPTS/M/2026'],
  ['hargaM2TimUta', 'Batas harga rusun subsidi Jakarta Timur & Utara', 'Rp/m²', 13500000, 'Kepmen PKP No. 23/KPTS/M/2026'],
  ['diskon', 'Diskon harga HUNIKITA karena tanpa biaya lahan', '%', 25, 'Asumsi tim'],
  ['sewaM2', 'Tarif sewa HUNIKITA', 'Rp/m²/bulan', 60000, 'Asumsi tim (±60% sewa pasar Jaksel)'],
  ['ipl', 'Iuran pengelolaan (IPL) rusun', 'Rp/m²/bulan', 10000, 'Asumsi tim (kisaran IPL rusun sederhana)'],
  ['dpC', 'Uang muka Skema C', '%', 1, 'FLPP'],
  ['bungaC', 'Bunga Skema C (KPR FLPP rusun)', '%/tahun', 5, 'FLPP; sebagian sumber menyebut 6% untuk rusun — cek ulang'],
  ['tenorC', 'Tenor Skema C', 'tahun', 20, 'Asumsi (FLPP bisa lebih panjang)'],
  ['marginB', 'Margin Skema B (sewa-beli)', '%/tahun', 7, 'Asumsi tim'],
  ['tenorB', 'Tenor Skema B', 'tahun', 25, 'Asumsi tim'],
  ['mbrNikah', 'Batas penghasilan MBR, menikah', 'Rp juta', 14, 'Permen PKP No. 5/2025'],
  ['mbrLajang', 'Batas penghasilan MBR, lajang', 'Rp juta', 12, 'Permen PKP No. 5/2025'],
  ['batasProgram', 'Batas penghasilan program HUNIKITA', 'Rp juta', 20, 'Asumsi tim'],
  ['rasio', 'Batas biaya hunian sehat', '% penghasilan', 30, 'Kaidah umum keterjangkauan'],
  ['hargaTapak', 'Harga rumah tapak subsidi (pinggiran)', 'Rp', 185000000, 'Batas harga Jabodetabek, BP Tapera'],
  ['detour', 'Faktor belok jalan', '×', 1.35, 'Asumsi'],
  ['vTransit', 'Kecepatan rata-rata KRL/MRT/LRT', 'km/jam', 30, 'Asumsi'],
  ['aksesHunian', 'Jalan/ojek dari rumah ke stasiun di area yang sama', 'menit', 10, 'Asumsi'],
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
