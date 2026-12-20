# HUNIKITA — Hunian Dekat Kerja

Prototipe (design thinking, SDG 11) layanan program pemerintah yang menyediakan hunian vertikal terjangkau
dekat tempat kerja, dengan mengalihfungsikan gedung dan lahan yang kurang termanfaatkan di Jakarta.

## Arsitektur
```
GitHub ──► Vercel (Next.js)
            ├─ Halaman: / (peta + alur 4 langkah: Cek kelayakan → Lokasi dekat stasiun → Simulasi cicilan → Daftar minat), /kebijakan, /asumsi
            ├─ Peta: MapLibre + basemap OpenFreeMap; pencarian: daftar tempat OSM + Photon
            ├─ Data GIS statis: public/data/*.json (hasil pipeline)
            └─ API: POST /api/tanggapan, GET /api/config ──► Google Apps Script ──► Google Sheet
                                                              (tab Tanggapan, Asumsi, Kandidat)
```
URL Apps Script dan token hanya ada di environment variable server (tidak terlihat di browser).

## Menjalankan lokal
```bash
npm install
cp .env.example .env.local   # isi APPS_SCRIPT_URL dan APPS_SCRIPT_TOKEN
npm run dev
```
Tanpa env, web tetap jalan dengan asumsi & kandidat bawaan; jawaban narasumber disimpan di perangkat dan
dikirim otomatis begitu API tersedia.

## Deploy ke Vercel
1. Import repo ini di Vercel (framework terdeteksi otomatis: Next.js).
2. Settings → Environment Variables: `APPS_SCRIPT_URL`, `APPS_SCRIPT_TOKEN`.
3. Deploy. Backend Sheet: lihat `apps-script/PANDUAN.md`.

## Pipeline data
```bash
pip install osmium geopandas pyogrio
python pipeline/extract.py jabodetabek.osm.pbf raw.pkl   # PBF dari extract.bbbike.org
python pipeline/load.py raw.pkl G.pkl
python pipeline/build_data.py G.pkl                      # menulis public/data/*.json
node pipeline/build_lahan.mjs                            # lahan kosong (+ --unduh untuk ambil ulang dari Overpass)
node pipeline/build_area.mjs                             # ringkasan 42 kecamatan (area.json)
```
Sumber: © OpenStreetMap contributors (ODbL). Kandidat gedung dan lahan bersifat ilustratif; okupansi per gedung tidak tersedia terbuka.
