// Menerima jawaban narasumber dan meneruskannya ke Google Sheet (tab "Tanggapan").
// URL Apps Script dan token tidak pernah dikirim ke browser.
const FIELDS = {
  waktu: 40, inisial: 20, status: 10, anak: 60, penghasilan_jt: 8, sewa_jt: 8, tempuh_mnt: 6, moda: 10,
  kantor: 120, kantor_pasangan: 120, tipe: 4, skema_dilihat: 4, rekomendasi_1: 160, gedung_dilihat: 160,
  biaya_hunikita: 14, menit_hunikita: 6, minat: 2, skema_pilihan: 4, biaya_maks_jt: 8, prioritas: 40,
  kekhawatiran: 300, komentar: 1000, id_klien: 40,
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
    data[k] = v == null ? '' : String(v).slice(0, max);
  }
  const m = Number(data.minat);
  if (!(m >= 1 && m <= 5)) return Response.json({ ok: false, error: 'Minat wajib 1–5' }, { status: 400 });

  try {
    const r = await fetch(url, { method: 'POST', body: JSON.stringify({ token, action: 'tanggapan', data }), headers: { 'Content-Type': 'text/plain;charset=utf-8' }, redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'ditolak');
    return Response.json({ ok: true });
  } catch (e) {
    return Response.json({ ok: false, error: 'Gagal menyimpan ke Sheet' }, { status: 502 });
  }
}
