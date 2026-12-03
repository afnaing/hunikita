// Mengambil tab "Asumsi" dan "Kandidat" dari Google Sheet lewat Apps Script.
// Bila belum dikonfigurasi atau gagal, frontend memakai nilai bawaan di repo.
export const dynamic = 'force-dynamic';

export async function GET() {
  const url = process.env.APPS_SCRIPT_URL, token = process.env.APPS_SCRIPT_TOKEN;
  if (!url || !token) return Response.json({ sumber: 'bawaan' });
  try {
    const r = await fetch(`${url}?action=config&token=${encodeURIComponent(token)}`, { next: { revalidate: 60 }, redirect: 'follow' });
    const j = await r.json();
    if (!j.ok) throw new Error(j.error || 'gagal');
    return Response.json({ sumber: 'sheet', asumsi: j.asumsi || {}, kandidat: j.kandidat || {} });
  } catch (e) {
    return Response.json({ sumber: 'bawaan', galat: String(e.message || e) });
  }
}
