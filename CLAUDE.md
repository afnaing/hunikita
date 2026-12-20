# CLAUDE.md — konteks proyek HUNIKITA

Baca file ini dulu sebelum mengubah apa pun. Bahasa kerja: Bahasa Indonesia.

## Konteks
- Tugas mata kuliah S2 Manajemen (Universitas Bakrie), metode **design thinking**, tema **SDG 11 – affordable housing**.
- Tenggat awal 6 Des 2026 (lewat). Kini: uji prototipe ke 5–8 pekerja (Jan–Mar 2027, slide 14 deck). Prototipe didemokan ke narasumber dan linknya dikirim ke dosen.
- Pemilik: Ale. Gaya kerja: langsung, jujur, tanpa basa-basi; cek kelayakan di awal.

## Hasil tahap design thinking
- **Empathize:** wawancara pekerja.
- **Define — masalah:** harga rumah di sekitar Jakarta Selatan tidak sejalan dengan kemampuan finansial.
- **Sasaran (deck 20 Des):** pekerja di Jakarta Selatan, penghasilan Rp 12–20 juta/bulan, usia 25–40, berkeluarga. Persona Raka (28) & Sinta (26).
- **Early adopter:** karyawan Jaksel, perantau, 25–35 tahun, sudah berkeluarga, masih mengontrak/sewa di Jaksel.
- **Ideate:** subsidi pemerintah untuk hunian layak (tapak/vertikal) — memanfaatkan lahan kosong atau mengalihfungsikan gedung perkantoran/bangunan berokupansi rendah menjadi hunian.
- **Goal prototipe (disepakati):** HUNIKITA adalah prototipe layanan dari program pemerintah yang menyediakan hunian vertikal terjangkau dekat tempat kerja dengan memanfaatkan gedung & lahan kurang termanfaatkan di Jakarta. Memperlihatkan bagaimana pekerja mengakses program itu dan menguji apakah solusi ini **diinginkan** (desirability), **layak dijalankan pemerintah berdasarkan regulasi** (feasibility), dan **terjangkau** (viability).
- **Cakupan (disepakati):** tempat kerja = Jakarta Selatan; lokasi hunian = seluruh DKI (diukur dari waktu tempuh).

## Keputusan desain
- **Arah (4 Des 2026):** prototipe memberi **solusi** ke pengguna; pendapat hanya pelengkap opsional di akhir.
- Alur 4 langkah (sejak v10): **Profil** (status + centang "Pasangan juga bekerja" bila menikah, anak: batita/balita/SD/SMP/SMA, penghasilan, tempat tinggal sekarang: sewa | KPR | keluarga, biaya, waktu tempuh, moda; KPR: opsi sewa rumah lama) → **Kantor** (cari / geser peta, lalu kantor pasangan bila dicentang) → **Area** (peringkat 42 kecamatan DKI, slider waktu tempuh maks; gedung contoh hanya opsi di dalam area) → **Solusi** (kartu rencana: skema rekomendasi, biaya incl. IPL, waktu, hemat jam; pilih tipe & skema; syarat ✓/✕; tabel Sekarang vs HUNIKITA vs pinggiran; gedung contoh atau info area; alur akses & dokumen; tombol "Ajukan minat (simulasi)" → nomor HK-xxxx → masukan "Bantu kami menguji" wajib). Tampilan terkini: lihat v6–v7 di bawah.
- Skema: **A** sewa terjangkau (juga untuk pemilik rumah jauh), **B** sewa-beli (missing middle, belum punya rumah), **C** milik bersubsidi FLPP (MBR, belum punya rumah). Pemilik KPR → hanya A; cicilan rumah lama ikut dihitung (dikurangi sewa rumah lama bila disewakan).
- Harga unit per kota (Kepmen 23/2026); IPL dihitung (asumsi Rp 10 rb/m²).
- UI HP: header 48 px + badge PROTOTYPE + menu samping (☰); banner lengkap di menu samping; di HP badge header 2 baris (strip kuning tetap di desktop & halaman dokumen); legenda peta dilipat.
- Hipotesis yang diuji: penerimaan gedung alih fungsi (minat ≥4), harga yang sanggup dibayar, kedekatan vs luas unit, minat milik vs sewa, minat pemilik KPR jauh terhadap sewa dekat kantor.
- Banner (diperbarui 4 Des): "PROTOTYPE - bukan layanan resmi." + tautan Ketentuan (/kebijakan#ketentuan) & Bantuan (/kebijakan#bantuan).
- Logo: `logo.jpg` di root → `public/logo.webp`, `app/icon.png`, `app/apple-icon.png`.
- Peta: area luar DKI dipudarkan (`public/data/mask.geojson`), maxBounds Jabodetabek. `/api/config` di-cache 60 dtk (ISR) dan tidak menahan peta.
- Solusi: email opsional untuk dihubungi kembali; input uang berformat Rupiah (disimpan dalam juta); kekhawatiran "Lainnya" bisa diisi.
- Halaman /kebijakan & /asumsi berbasis kartu yang dibuka saat diketuk.
- **v3 (4 Des):** tema warna dari logo (`--brand` teal #0b7a7d, `--brand-2` navy #0e5a88, `--leaf` #4cb848); tiap langkah tanpa teks penjelasan, cukup tombol **?** bulat → popup (komponen `Info`/`Modal`, portal ke body); langkah 1–2 ringkas (input 38 px, h2 17 px, chip cepat geser horizontal); moda "Transum" (KRL/MRT/LRT/TransJakarta, nilai tetap `transit`).
- "Ajukan minat (simulasi)" membuka popup ringkasan + email opsional → nomor HK-xxxx → form "Bantu kami menguji ide ini" (sejak v7 wajib). Form masukan tidak lagi ada di langkah 4.
- Legenda peta: MRT/KRL/LRT/Gedung contoh/Halte bisa dinyalakan-dimatikan (state `lay`).
- **v4 hibrida (5 Des):** lembar bawah yang ditarik dihapus. HP memakai mode `stage m-<mode>`: langkah 1 & 4 = peta strip di atas + halaman (`strip`); langkah 2 = form layar penuh, dipecah 3 bagian (Keluarga/Keuangan/Perjalanan, state `sub`); langkah 3 = peta penuh + kartu area geser + tombol Daftar (`map`/`form`); "Pilih di peta" = peta pemilih layar penuh dengan pin tetap di tengah, nama tempat dari Photon reverse, tombol lokasi saya (`pick`). Desktop tetap panel kiri + peta. Masuk langkah 3, area terbaik otomatis terpilih sehingga contoh gedung langsung tampil.
- **v5 (5 Des):** di HP semua langkah memakai peta penuh sebagai latar: langkah 1 = peta pemilih (pin tengah, pilihan cepat, centang pasangan → lanjut pilih kantor pasangan); langkah 2 & 4 = dok bawah berisi kartu yang digeser (`cards`, tab di atas kartu); langkah 3 = kartu area geser. Penanda gedung/area/kantor digambar sebagai layer peta (ikon kanvas), bukan elemen HTML.
- **v6 (5 Des, setelah uji HP):** kartu geser di langkah 2 & 4 dibatalkan. Langkah 2 = lembar bawah setinggi isi, bagian demi bagian (tanpa tab, kembali pakai ←); langkah 4 = ringkasan rencana + tipe unit + menu (Skema & syarat, Bandingkan biaya, Tentang area/Gedung, Cara mengakses) yang membuka popup (`sec4`). Langkah 3 tampilan daftar: tombol "Lihat di peta" di baris header langkah. Langkah 1 (peta pemilih) & 3 (kartu area geser) tetap.
- **v7:** pin pemilih di HP berada di tengah ruang peta yang terlihat (antara kotak cari dan kartu bawah, `pinOff` dinamis). Blok PROTOTYPE di dalam langkah dihapus; di HP diganti badge header 2 baris "PROTOTYPE / bukan layanan resmi" (desktop tetap strip kuning). Tombol back perangkat ditangani aplikasi (history guard + `backRef`): tutup menu/popup → bagian/langkah sebelumnya; baru keluar dari langkah 1. Tombol ? langkah 2 & 4 di HP ada di baris "Langkah x dari 4".
- Masukan "Bantu kami menguji ide ini" wajib (minat, prioritas, biaya maks, kekhawatiran) setelah ajukan minat.
- **v8 lahan kosong (7 Des):** sumber pasokan kedua di samping gedung alih fungsi. Data = OSM `landuse=greenfield` saja (lewat Overpass, bukan PBF) ≥3.000 m², di DKI, tanpa tag air/hutan/taman, <25% tertutup bangunan OSM → 57 lahan; + kurasi bersumber kredibel di `pipeline/lahan_kurasi.json` (Perumnas Blok K Pulogebang, KAI Kampung Bandan; titik perkiraan). Masuk `kandidat.json` dengan `jenis:"lahan"` (id `lw…`/`lr…`/`k-…`), poligon di `public/data/lahan.geojson`. Potensi unit = luas × `klbLahan` × `efLahan` ÷ `luasUnitLahan` (tab Asumsi), kecuali `unitTetap` dari sumber. Skor area: lahan hanya menambah komponen pasokan yang sudah ada (bobot 10, maks 1.000 unit) — waktu tempuh tetap penentu. Peta: belah ketupat hijau + poligon, toggle legenda "Lahan kosong (ilustratif)". Langkah 3: daftar maks 5 gedung + 3 lahan; langkah 4: menu "Lahan contoh" (jalur regulasi + tautan sumber). Lahan yang belum ada di tab Kandidat tetap tampil. Masukan: pertanyaan wajib baru "lebih suka gedung alih fungsi / bangunan baru di lahan kosong / sama saja" (`pilihan_pasokan`).
- **v9 (7 Des, setelah uji HP):** tombol utara (kompas) — HP: tombol bulat `.north` (ikon ikut berputar), desktop: kompas NavigationControl. Langkah 4 di HP: ringkasan → tombol **"Jelajahi lokasi di peta →"** → mode `explore` (peta penuh, bar atas, kartu bawah `.xcard`: skema/biaya/waktu, chip layer Sekolah/Kesehatan/Halte/Gedung/Lahan, tombol Ringkasan + **Ajukan minat (simulasi)**); back perangkat: jelajah → ringkasan → langkah 3. Fasilitas langkah 4: dengan gedung/lahan contoh = sekolah ≤1 km & kesehatan ≤2 km (dengan jarak), tanpa contoh = semua di dalam kecamatan. Ikon fasilitas per jenis ala OSM (pendidikan cokelat: TK/SD/SMP/SMA; kesehatan merah: H rumah sakit, + puskesmas, + putih klinik/dokter), layer symbol `fac`; ketuk ikon/stasiun/halte di HP → popup nama.
- **v10 (7 Des, setelah uji HP):** urutan langkah dirombak: **1 Profil** (Keluarga/Keuangan/Perjalanan, `SUB1`; di HP layar penuh tanpa peta, mode `form`) → **2 Kantor** (HP: peta pemilih; tombol ← ke profil; lalu kantor pasangan bila `adaP`) → 3 Area → 4 Solusi. Centang "Pasangan juga bekerja" pindah ke Keluarga (hanya bila menikah; pilih Lajang → `adaP` false). Pin pemilih di HP di 42% ruang peta terlihat (sedikit di atas tengah). Huruf "U" di tombol utara dihapus. Teks, tombol, kartu di HP diperkecil (blok CSS v10).
- **v11 (7 Des):** anak ditampilkan ke bawah dengan label "Anak ke-n". Form "Bantu kami menguji" dirombak jadi kuesioner bernomor 1–6 (semua wajib, penanda ✓ + hitungan terjawab): 1 minat skala 1–5 berlabel, 2 gedung vs lahan, 3 prioritas, 4 biaya maksimal sebagai **rentang** (`<2`, `2-3`, `3-4`, `4-5`, `>5` juta; acuan biaya rencana & sekarang ditampilkan) — input Rupiah bebas dihapus, 5 kekhawatiran (pilih banyak), 6 skema (tidak lagi otomatis terisi rekomendasi). Komentar & inisial di bagian lipat opsional. Komponen `Tanya`/`Pilih`.
- **v12 (7 Des):** isian uang di Keuangan wajib dan kosong tidak dibaca 0 (`sewa: ''` saat ganti status tinggal; kontribusi keluarga boleh 0 bila diketik). Pemilik KPR wajib menjawab "Rumah lama disewakan? Ya/Tidak" (`disewakan`); bila Ya, pendapatan sewa wajib > 0. Lanjut diblok + kotak merah + pesan; navigasi langkah juga terkunci bila profil belum lengkap (`kurangUang`, `profilOk`).
- **v13 (7 Des):** isian angka (`Num`, waktu ke kantor) berupa teks numerik: bisa dikosongkan, kosong = belum diisi (wajib > 0, `kurangTempuh`), placeholder contoh, bukan "0". Pencarian kantor ala Google Maps: tiap hasil = nama + jenis (chip) + alamat lengkap (`alamat()`: jalan & nomor, kelurahan, Kec., kota dari `kecamatan.geojson`, kode pos dari Photon); hasil gazetteer dilengkapi alamat Photon (nama sama ≤300 m) atau reverse (maks 3, di-cache). Nama OSM generik ("Kantor", "Gedung", `GENERIK`) diganti nama jalan. Alamat ikut disimpan (`kantor.a`) dan tampil di kartu pemilih & lokasi terpilih.
- **v14 (7 Des):** memilih hasil pencarian menutup keyboard HP (blur). Langkah 3 HP: bar kartu menampilkan "N area / durasi maks. ke kantor" di samping stepper menit. Langkah 4: pemilih **Lokasi contoh** (select + tombol ‹ ›, opsi "Tanpa contoh (info area)" + optgroup gedung/lahan dengan menit & keterangan; daftar `contoh` = 5 gedung + 3 lahan teratas, sama dengan langkah 3, `geserContoh`); di mode Jelajahi HP tombol ‹ › di kepala `.xcard` dengan penanda "Gedung contoh n/N". Rekomendasi, biaya, waktu, dan menu ikut berubah.

- **v15 (20 Des, selaras deck & video v2 di `data/`):** alur internal 5 langkah ditampilkan 4: **1 Cek kelayakan** (sub Kelayakan/Kondisi sekarang/Keluarga + kantor = step 1–2 internal; field baru: sudah punya rumah `punya`, BPJS TK ≥1 th `bpjs`, KTP DKI `ktpDki`; hunian sewa | keluarga | milik) → **2 Lokasi dekat stasiun** (kandidat gedung/lahan ≤ `jalanMaks` 800 m dari stasiun, urut waktu transum ke kantor ≤ `maxMenit` 30; nama "HuniKita <stasiun>" + nama asli; lingkaran 800 m; peringkat kecamatan dihapus) → **3 Simulasi cicilan** (tipe 21/36/45, harga = luas × harga kota tanpa diskon, uang muka Rp0 bila PUMP/FPPR, tenor slider, cicilan + bar 30%, grafik tetap vs mengambang, menu Bandingkan biaya/Gedung/Syarat/Kunci keterjangkauan) → **4 Daftar minat** (3 ketentuan wajib, perusahaan wajib, email opsional → HK-xxxx "Minat tercatat" → kuesioner 7 pertanyaan: minat, gedung vs lahan, paham tetap vs mengambang, prioritas, biaya maks, pra-pesan, kekhawatiran). Skema A/B/C diganti **Tier 1** (≤ MBR → FLPP rusun 6% tetap s.d. 40 th) / **Tier 2** (MBR–Rp 20 jt → KPR MLT bila BPJS TK, atau komersial 7,5% 3 th lalu 12%); punya rumah atau >Rp 20 jt = tidak memenuhi. FPPR hanya KTP DKI ≤ Rp 14,8 jt. Kurasi baru: Hunian Manggarai (`berjalan`, preseden, 3.784 unit) & eks rumah jabatan DPR Kalibata (perkiraan). /kebijakan ditulis ulang mengikuti deck (persona, 5 pilar, tier, why now, model bisnis 400 unit, SDG 11, peta jalan 2027).

## Arsitektur
- Next.js 15 (App Router, JS) di Vercel; repo `github.com/afnaing/hunikita`.
- Peta: `maplibre-gl` + basemap OpenFreeMap (`tiles.openfreemap.org/styles/positron`), fallback latar polos bila gagal.
- Pencarian: `public/data/tempat.json` (gazetteer OSM) + Photon (`photon.komoot.io`).
- Backend: **Google Apps Script + Google Sheet** (Supabase sengaja TIDAK dipakai). Browser → `/api/tanggapan` & `/api/config` (Next route) → Apps Script. Env: `APPS_SCRIPT_URL`, `APPS_SCRIPT_TOKEN` (jangan di-commit).
- Sheet tab: `Tanggapan` (satu baris per sesi, kunci `id_klien`, upsert; kolom baru otomatis), `Asumsi` (kunci/nilai, menimpa `lib/asumsi.js`), `Kandidat` (kolom `id`, `tampil` ya/tidak, `nama_tampil`, `catatan`). Kode: `apps-script/Code.gs`, panduan: `apps-script/PANDUAN.md`, isi awal: `apps-script/kandidat.csv`.

## File penting
- `components/App.jsx` — seluruh alur + peta + lembar bawah. `components/Nav.jsx` — menu & menu samping. `lib/calc.js` — skema, waktu tempuh (gedung & area), ongkos, skor, pembanding. `lib/asumsi.js` — nilai awal asumsi & daftar pinggiran.
- `app/kebijakan/page.jsx` — goal, D-F-V, celah kebijakan, dasar regulasi, alur layanan, metode. `app/asumsi/page.jsx`.
- `pipeline/` — `extract.py` (PBF → pickle), `load.py`, `build_data.py` (→ `public/data/*.json`, `pipeline/out/kandidat_untuk_sheet.csv`).
  `build_lahan.mjs` (lahan kosong; `--unduh` untuk ambil ulang dari Overpass ke `pipeline/in/`; → kandidat.json, lahan.geojson, `pipeline/out/lahan_untuk_sheet.csv`).
  `build_area.mjs` (→ `public/data/area.json`, ringkasan per kecamatan). Urutan: build_data.py → build_lahan.mjs → build_area.mjs.
  Jalankan: `python pipeline/extract.py jabodetabek.osm.pbf raw.pkl && python pipeline/load.py raw.pkl G.pkl && python pipeline/build_data.py G.pkl [administrasi_BIG.gpkg]`.
  Input PBF: BBBike, kotak 106.36,-6.69 – 107.69,-5.88 (±208 MB, tidak di-commit). Layer BIG saat ini hanya Jakarta Selatan (65 kelurahan); kota lain memakai batas OSM.

## Angka & sumber kunci
- Batas MBR Jabodetabek: Rp 12 jt lajang / Rp 14 jt menikah (Permen PKP 5/2025). Batas program (Tier 2): Rp 20 jt.
- Batas harga rusun subsidi Jaksel/Jakbar Rp 14 jt/m², Jakpus 14,5, Jaktim/Jakut 13,5; luas 21–45 m² (Kepmen PKP 23/KPTS/M/2026).
- Rumah tapak subsidi Jabodetabek Rp 185 jt (FLPP 5%). **FLPP rusun 6% tetap, tenor s.d. 40 th** (Kepmen PKP 1721/KPTS/M/2026; Komite Tapera Jun 2026). KPR MLT BPJS TK: plafon Rp 500 jt, s.d. 30 th, BI-Rate (6,25% sejak 16 Des 2026) + maks. 5%; PUMP s.d. Rp 150 jt, JHT ≥1 th. Contoh deck: Rp 504 jt, 6%, 480 bln → Rp 2.773.077.
- Okupansi kantor non-CBD Jaksel ±75,8%, stok ±1,56 jt m² (CBRE Q1 2026).
- Regulasi alih fungsi: PP 27/2014 jo. PP 28/2020 & PMK 115/PMK.06/2020 (pemanfaatan BMN: sewa, pinjam pakai, KSP, BGS/BSG, KSPI); PP 16/2021 (perubahan fungsi → PBG perubahan + SLF); Perpres 38/2015 (KPBU); Pergub DKI 31/2022 (RDTR); UU 1/2011; UU 20/2011.
- Temuan penting: dengan FLPP, cicilan rusun subsidi tipe 36 di bawah 30% penghasilan sasaran → hambatannya **pasokan/lahan**, bukan pembiayaan. Ini argumen utama untuk peran pemerintah.

## Status (20 Des 2026)
- [x] Data GIS DKI + Bodetabek diolah; 399 kandidat di kandidat.json = 338 gedung (39 tampil) + 61 lahan (semua tampil, 4 kurasi) → 100 tampil; area.json 42 kecamatan (tidak lagi dipakai di alur v15).
- [ ] v15: jalankan ulang `setup` Apps Script agar kolom & asumsi baru (bungaFlpp, tenorFlpp, bungaMlt, jalanMaks, fpprMaks, dst.) masuk Sheet; nilai lama (diskon, sewaM2, bungaC, …) boleh dihapus dari tab Asumsi.
- [x] Apps Script terpasang, token cocok; Sheet tab Asumsi & Kandidat terisi.
- [x] GitHub `afnaing/hunikita` (main); Vercel `hunikita-topaz.vercel.app` (vercel.json memaksa framework nextjs; Next 15.5.29 karena CVE-2025-66478).
- [x] Redesain v2: alur 4 langkah berbasis area + Solusi, profil anak & status hunian, UI HP ringkas.
- [x] Code.gs v2 terpasang; kirim dari produksi masuk ke tab Tanggapan.
- [x] UI v3–v7 (tema logo, popup ?, peta pemilih, kartu area geser, menu solusi, back HP) di produksi.
- [ ] Kurasi kandidat (BUMN Antam/PLN berlabel pemerintah; Manggala Wanabakti = KLHK berlabel swasta; Gedoeng BNI kemungkinan cagar budaya).
- [x] Lapisan lahan kosong (v8): 57 greenfield OSM + 2 kurasi.
- [ ] Opsional: layer BIG seluruh DKI. Jalankan ulang `setup` Apps Script agar 3 asumsi lahan muncul di tab Asumsi.

## Hal yang perlu diingat
- Okupansi per gedung tidak tersedia terbuka → semua kandidat berlabel ilustratif; jangan klaim gedung kosong.
- Waktu tempuh = jarak garis lurus × faktor belok ÷ kecepatan moda (estimasi, tulis jujur).
- Folder `data/` di root (di-gitignore sebagai `/data/`, bukan `public/data/`): bahan referensi lokal — video prototipe awal & slide pitch deck (update 19 Des 2026). Jangan di-commit.
- Prototipe v1 (HTML tunggal, hanya Jaksel) masih ada sebagai artifact claude.ai — sudah digantikan versi ini.
