# Memasang backend Google Sheet (±10 menit)

1. **Buka Google Sheet** yang terhubung dengan Apps Script kalian (Extensions → Apps Script).
2. **Ganti seluruh isi `Code.gs`** dengan file `Code.gs` di folder ini. Simpan.
3. **Pasang token rahasia**: di editor Apps Script → ⚙️ Project Settings → *Script Properties* → Add property  
   - Property: `TOKEN`  
   - Value: token yang sama dengan `APPS_SCRIPT_TOKEN` di Vercel.
4. **Jalankan `setup`**: pilih fungsi `setup` di toolbar → Run → izinkan akses. Ini membuat tab `Tanggapan`, `Asumsi` (sudah terisi), dan `Kandidat`.
5. **Isi tab Kandidat**: buka tab `Kandidat` → File → Import → Upload `kandidat.csv` → *Replace current sheet*.  
   Kolom `tampil` = `ya`/`tidak` menentukan gedung yang muncul. Kolom `nama_tampil` dan `catatan` boleh diedit.
6. **Deploy ulang**: Deploy → Manage deployments → ✏️ Edit → Version: *New version* → Deploy.  
   Pastikan *Execute as: Me* dan *Who has access: Anyone*. URL `/exec` tetap sama.
7. **Uji**: buka `URL_EXEC?action=ping&token=TOKEN` di browser → harus muncul `{"ok":true}`.

## Catatan
- Mengubah angka di tab `Asumsi` (kolom `nilai`) langsung dipakai web dalam ±1 menit, tanpa deploy ulang.
- Jangan ubah kolom `kunci` di tab Asumsi dan kolom `id` di tab Kandidat.
- Jawaban narasumber masuk ke tab `Tanggapan`, satu baris per jawaban.
