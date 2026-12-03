'use client';
import { useEffect, useState } from 'react';
import { ASUMSI } from '@/lib/asumsi';
export default function Asumsi() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => { fetch('/api/config').then((r) => r.json()).then(setCfg).catch(() => setCfg({ sumber: 'bawaan' })); }, []);
  const v = (k, d) => (cfg?.asumsi && cfg.asumsi[k] != null ? cfg.asumsi[k] : d);
  return (
    <article className="doc">
      <h1>Asumsi & data</h1>
      <p className="lead">Angka yang dipakai prototipe. Tim mengubahnya di Google Sheet (tab <b>Asumsi</b>); halaman ini memperbarui diri dalam ±1 menit.</p>
      <p className="note">Sumber nilai saat ini: {cfg ? (cfg.sumber === 'sheet' ? 'Google Sheet' : 'nilai bawaan di kode (Sheet belum tersambung)') : 'memuat…'}</p>
      <div className="scroll"><table className="tbl stack"><thead><tr><th>Asumsi</th><th>Nilai</th><th>Satuan</th><th>Sumber</th></tr></thead><tbody>
        {ASUMSI.map(([k, l, u, d, s]) => <tr key={k}><td>{l}</td><td style={{ whiteSpace: 'nowrap', fontWeight: 700 }}>{Number(v(k, d)).toLocaleString('id-ID')}</td><td>{u}</td><td>{s}</td></tr>)}
      </tbody></table></div>
      <h2>Sumber data</h2>
      <ul>
        <li>OpenStreetMap contributors (ODbL), ekstrak BBBike Jabodetabek, Desember 2026.</li>
        <li>Batas harga rusun subsidi: Kepmen PKP No. 23/KPTS/M/2026. Batas penghasilan MBR: Permen PKP No. 5/2025. Batas harga rumah tapak subsidi Jabodetabek: BP Tapera.</li>
        <li>Pasar perkantoran non-CBD Jakarta Selatan: CBRE Research Q1 2026.</li>
        <li>Sewa apartemen pasar Jakarta Selatan (iklan 2026) sebagai pembanding tarif sewa HUNIKITA: ±Rp 75–200 ribu/m²/bulan.</li>
      </ul>
    </article>
  );
}
