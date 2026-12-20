// Menerima pengajuan minat & masukan narasumber dan meneruskannya ke Google Sheet (tab "Tanggapan").
// Satu sesi = satu baris (kunci id_klien); kiriman berikutnya dari sesi yang sama memperbarui baris itu.
// URL Apps Script dan token tidak pernah dikirim ke browser.
const FIELDS = {
  id_klien: 40, waktu: 40, ref: 20, diajukan: 4, inisial: 20, status: 10, anak: 80, penghasilan_jt: 8,
  punya_rumah: 6, bpjs_tk: 6, ktp_dki: 6, hunian_sekarang: 12, biaya_sekarang_jt: 8, tempuh_mnt: 8, moda: 10,
  kantor: 120, kantor_pasangan: 120, maks_menit: 8, lokasi_cocok: 8, lokasi_dipilih: 80, lokasi_nama: 120,
  jenis_lokasi: 8, stasiun: 60, jalan_kaki_mnt: 8, menit_hunikita: 8, tier: 8, kpr: 6, tipe: 8, harga_unit_jt: 8,
  uang_muka: 40, bunga: 8, tenor_th: 8, cicilan: 12, persen_penghasilan: 8, ketentuan_setuju: 4, perusahaan: 120,
  email: 120, minat: 8, pilihan_pasokan: 40, paham_cicilan: 12, prioritas: 40, biaya_maks_jt: 8, pra_pesan: 10,
  kekhawatiran: 300, komentar: 1000,
};
const hits = new Map();

export async function POST(req) {
  const url = process.env.APPS_SCRIPT_URL, token = process.env.APPS_SCRIPT_TOKEN;
  if (!url || !token) return Response.json({ ok: false, error: 'Server belum dikonfigurasi' }, { status: 503 });
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'x', now = Date.now();
  const h = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (h.length >= 20) return Response.json({ ok: false, error: 'Terlalu banyak kiriman' }, { status: 429 });
  hits.set(ip, [...h, now]);

  let body;
  try { body = await req.json(); } catch { return Response.json({ ok: false, error: 'Format salah' }, { status: 400 }); }
  if (body?.website) return Response.json({ ok: true }); // honeypot
  const data = {};
  for (const [k, max] of Object.entries(FIELDS)) {
    const v = body?.[k];
    if (v != null && v !== '') data[k] = String(v).slice(0, max);
  }
  if (!data.id_klien) return Response.json({ ok: false, error: 'id_klien wajib' }, { status: 400 });
  if (data.email && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(data.email)) delete data.email;
  if (data.minat != null && !(+data.minat >= 1 && +data.minat <= 5)) return Response.json({ ok: false, error: 'Minat harus 1–5' }, { status: 400 });

  try {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify({ token, action: 'tanggapan', data }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'ditolak');
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: 'Gagal menyimpan ke Sheet' }, { status: 502 });
  }
}
