# CLAUDE.md — konteks proyek HUNIKITA

Baca file ini dulu sebelum mengubah apa pun. Bahasa kerja: Bahasa Indonesia.

## Konteks
- Tugas mata kuliah S2 Manajemen (Universitas Bakrie), metode **design thinking**, tema **SDG 11 – affordable housing**.
- Tenggat: **Minggu sore, 6 Desember 2026**. Prototipe didemokan langsung ke narasumber dan linknya dikirim ke dosen.
- Pemilik: Ale. Gaya kerja: langsung, jujur, tanpa basa-basi; cek kelayakan di awal.

## Hasil tahap design thinking
- **Empathize:** wawancara pekerja.
- **Define — masalah:** harga rumah di sekitar Jakarta Selatan tidak sejalan dengan kemampuan finansial.
- **Sasaran:** pekerja di Jakarta Selatan, penghasilan Rp 12–15 juta/bulan, usia 25–45.
- **Early adopter:** karyawan Jaksel, perantau, 25–35 tahun, sudah berkeluarga, masih mengontrak/sewa di Jaksel.
- **Ideate:** subsidi pemerintah untuk hunian layak (tapak/vertikal) — memanfaatkan lahan kosong atau mengalihfungsikan gedung perkantoran/bangunan berokupansi rendah menjadi hunian.
- **Goal prototipe (disepakati):** HUNIKITA adalah prototipe layanan dari program pemerintah yang menyediakan hunian vertikal terjangkau dekat tempat kerja dengan memanfaatkan gedung & lahan kurang termanfaatkan di Jakarta. Memperlihatkan bagaimana pekerja mengakses program itu dan menguji apakah solusi ini **diinginkan** (desirability), **layak dijalankan pemerintah berdasarkan regulasi** (feasibility), dan **terjangkau** (viability).
- **Cakupan (disepakati):** tempat kerja = Jakarta Selatan; lokasi hunian = seluruh DKI (diukur dari waktu tempuh).

## Keputusan desain
- Alur 5 langkah: **Kantor** (cari lokasi / ketuk peta, opsional kantor pasangan) → **Profil** (status, anak + jenjang, penghasilan, sewa & waktu tempuh sekarang, moda) → **Pilihan** (skema A/B/C, tipe unit, slider waktu tempuh maks, daftar gedung berskor) → **Banding** (Sekarang vs HUNIKITA vs rumah subsidi pinggiran + konsep alih fungsi + fasilitas sekitar) → **Pendapat** (minat 1–5, skema pilihan, prioritas, biaya maks, kekhawatiran, komentar).
- Skema: **A** sewa terjangkau, **B** sewa-beli (untuk *missing middle* di atas batas MBR), **C** milik bersubsidi (KPR FLPP rusun).
- Hipotesis yang diuji: penerimaan gedung alih fungsi (minat ≥4), harga yang sanggup dibayar, kedekatan vs luas unit, minat milik vs sewa.
- Banner wajib: "PROTOTYPE - bukan layanan resmi. Gedung kandidat bersifat ilustratif; status hunian gedung tidak diketahui."

## Arsitektur
- Next.js 15 (App Router, JS) di Vercel; repo `github.com/afnaing/hunikita`.
- Peta: `maplibre-gl` + basemap OpenFreeMap (`tiles.openfreemap.org/styles/positron`), fallback latar polos bila gagal.
- Pencarian: `public/data/tempat.json` (gazetteer OSM) + Photon (`photon.komoot.io`).
- Backend: **Google Apps Script + Google Sheet** (Supabase sengaja TIDAK dipakai). Browser → `/api/tanggapan` & `/api/config` (Next route) → Apps Script. Env: `APPS_SCRIPT_URL`, `APPS_SCRIPT_TOKEN` (jangan di-commit).
- Sheet tab: `Tanggapan` (jawaban), `Asumsi` (kunci/nilai, menimpa `lib/asumsi.js`), `Kandidat` (kolom `id`, `tampil` ya/tidak, `nama_tampil`, `catatan`). Kode: `apps-script/Code.gs`, panduan: `apps-script/PANDUAN.md`, isi awal: `apps-script/kandidat.csv`.

## File penting
- `components/App.jsx` — seluruh alur + peta. `lib/calc.js` — skema, waktu tempuh, ongkos, skor, pembanding. `lib/asumsi.js` — nilai awal asumsi & daftar pinggiran.
- `app/kebijakan/page.jsx` — goal, D-F-V, celah kebijakan, dasar regulasi, alur layanan, metode. `app/asumsi/page.jsx`.
- `pipeline/` — `extract.py` (PBF → pickle), `load.py`, `build_data.py` (→ `public/data/*.json`, `pipeline/out/kandidat_untuk_sheet.csv`).
  Jalankan: `python pipeline/extract.py jabodetabek.osm.pbf raw.pkl && python pipeline/load.py raw.pkl G.pkl && python pipeline/build_data.py G.pkl [administrasi_BIG.gpkg]`.
  Input PBF: BBBike, kotak 106.36,-6.69 – 107.69,-5.88 (±208 MB, tidak di-commit). Layer BIG saat ini hanya Jakarta Selatan (65 kelurahan); kota lain memakai batas OSM.

## Angka & sumber kunci
- Batas MBR Jabodetabek: Rp 12 jt lajang / Rp 14 jt menikah (Permen PKP 5/2025).
- Batas harga rusun subsidi Jaksel/Jakbar Rp 14 jt/m², Jakpus 14,5, Jaktim/Jakut 13,5; luas 21–45 m² (Kepmen PKP 23/KPTS/M/2026).
- Rumah tapak subsidi Jabodetabek Rp 185 jt. Bunga FLPP 5% (beberapa sumber: rusun 6% — belum pasti).
- Okupansi kantor non-CBD Jaksel ±75,8%, stok ±1,56 jt m² (CBRE Q1 2026).
- Regulasi alih fungsi: PP 27/2014 jo. PP 28/2020 & PMK 115/PMK.06/2020 (pemanfaatan BMN: sewa, pinjam pakai, KSP, BGS/BSG, KSPI); PP 16/2021 (perubahan fungsi → PBG perubahan + SLF); Perpres 38/2015 (KPBU); Pergub DKI 31/2022 (RDTR); UU 1/2011; UU 20/2011.
- Temuan penting: dengan FLPP, cicilan rusun subsidi tipe 36 di bawah 30% penghasilan sasaran → hambatannya **pasokan/lahan**, bukan pembiayaan. Ini argumen utama untuk peran pemerintah.

## Status (3 Des 2026, 16:00 WIB)
- [x] Data GIS DKI + Bodetabek diolah; 338 kandidat gedung, 39 tampil (16 Jaksel pilihan tim + otomatis kota lain).
- [x] App Next.js lengkap; build sukses; alur diuji di Playwright (desktop & HP) dengan mock Apps Script.
- [ ] Push ke GitHub (belum — akses GitHub sesi sebelumnya tidak tersambung).
- [ ] Pasang `Code.gs`, Script Property `TOKEN`, jalankan `setup()`, impor `kandidat.csv`, deploy ulang Web App.
- [ ] Vercel: import repo, isi env, deploy. Verifikasi basemap OpenFreeMap & pencarian Photon (belum bisa diuji di sandbox).
- [ ] Kurasi kandidat di luar Jaksel lewat tab Kandidat (beberapa pilihan otomatis kurang pas).
- [ ] Opsional: layer BIG seluruh DKI untuk batas kecamatan/kelurahan kota lain.
- [ ] Opsional: lapisan lahan kosong (digitasi manual QGIS) — saat ini dikeluarkan.

## Hal yang perlu diingat
- Okupansi per gedung tidak tersedia terbuka → semua kandidat berlabel ilustratif; jangan klaim gedung kosong.
- Waktu tempuh = jarak garis lurus × faktor belok ÷ kecepatan moda (estimasi, tulis jujur).
- Prototipe v1 (HTML tunggal, hanya Jaksel) masih ada sebagai artifact claude.ai — sudah digantikan versi ini.
