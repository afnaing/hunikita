// Menerima pengajuan minat & masukan narasumber dan meneruskannya ke Google Sheet (tab "Tanggapan").
// Satu sesi = satu baris (kunci id_klien); kiriman berikutnya dari sesi yang sama memperbarui baris itu.
// URL Apps Script dan token tidak pernah dikirim ke browser.
const FIELDS = {
  id_klien: 40, waktu: 40, ref: 20, diajukan: 4, inisial: 20, status: 10, anak: 80, penghasilan_jt: 8,
  hunian_sekarang: 12, biaya_sekarang_jt: 8, sewa_rumah_lama_jt: 8, tempuh_mnt: 6, moda: 10,
  kantor: 120, kantor_pasangan: 120, maks_menit: 4, area_teratas: 60, area_dipilih: 60, gedung_dilihat: 160,
  tipe: 4, skema_rekomendasi: 4, skema_memenuhi: 8, biaya_hunikita: 14, persen_penghasilan: 4, menit_hunikita: 6,
  minat: 2, pilihan_pasokan: 40, skema_pilihan: 4, email: 120, biaya_maks_jt: 8, prioritas: 40, kekhawatiran: 300, komentar: 1000,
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
