'use client';
import { useEffect, useState } from 'react';
import { ASUMSI } from '@/lib/asumsi';

const GRUP = [
  ['Harga unit', 'red', ['hargaM2', 'hargaM2Pusat', 'hargaM2TimUta', 'ipl', 'hargaTapak']],
  ['Pembiayaan (KPR)', 'red', ['bungaFlpp', 'tenorFlpp', 'dpFlpp', 'bungaMlt', 'tenorMlt', 'bungaFix', 'thFix', 'bungaFloat', 'bungaFloatMaks', 'tenorKomersial', 'dpKomersial', 'bungaTapak']],
  ['Penghasilan & syarat', 'amber', ['mbrNikah', 'mbrLajang', 'batasProgram', 'fpprMaks', 'rasio']],
  ['Lokasi & perjalanan', 'blue', ['jalanMaks', 'menitMaks', 'vJalan', 'detour', 'vTransit', 'aksesTransit', 'vMotor', 'vMobil', 'feederPinggiran', 'ongkosTransitTetap', 'ongkosTransitKm', 'ongkosFeederPinggiran', 'ongkosMotorKm', 'ongkosMobilKm', 'hariKerja']],
  ['Potensi lahan kosong', 'green', ['klbLahan', 'efLahan', 'luasUnitLahan']],
];
const fmt = (v, u) => {
  if (/^Rp/.test(u) && v >= 1e6) return `Rp ${(v / 1e6).toLocaleString('id-ID')} jt${u.replace(/^Rp/, '')}`;
  if (/^Rp/.test(u)) return `Rp ${v.toLocaleString('id-ID')}${u.replace(/^Rp/, '')}`;
  if (u === 'Rp juta') return `Rp ${v.toLocaleString('id-ID')} jt`;
  return `${v.toLocaleString('id-ID')}${/^[%×]/.test(u) ? '' : ' '}${u}`;
};

export default function Asumsi() {
  const [cfg, setCfg] = useState(null);
  useEffect(() => { fetch('/api/config').then((r) => r.json()).then(setCfg).catch(() => setCfg({ sumber: 'bawaan' })); }, []);
  const v = (k, d) => (cfg?.asumsi && cfg.asumsi[k] != null ? cfg.asumsi[k] : d);
  const by = Object.fromEntries(ASUMSI.map((a) => [a[0], a]));
  return (
    <article className="doc">
      <h1>Asumsi & data</h1>
      <p className="tapnote">Ketuk kartu untuk melihat sumbernya.</p>
      {GRUP.map(([g, c, keys]) => (
        <section key={g}>
          <h2 className="sec">{g}</h2>
          <div className="tiles">
            {keys.filter((k) => by[k]).map((k) => { const [, l, u, d, s] = by[k]; return (
              <details key={k} className={'tile ' + c}><summary><small>{l}</small><b>{fmt(Number(v(k, d)), u)}</b></summary><p>{s}</p></details>
            ); })}
          </div>
        </section>
      ))}
      <h2 className="sec">Sumber data</h2>
      <ul className="srcs">
        <li>OpenStreetMap contributors (ODbL), ekstrak BBBike Jabodetabek, Desember 2026.</li>
        <li>Lahan kosong: poligon OpenStreetMap <code>landuse=greenfield</code> lewat Overpass API (Desember 2026), ≥3.000 m², di dalam DKI, tidak bertanda air/hutan/taman, dan &lt;25% tertutup bangunan. Ilustratif — tidak diverifikasi di lapangan dan kepemilikannya belum diketahui. Ditambah lahan yang diberitakan untuk program perumahan (Perumnas Blok K Pulogebang, lahan KAI Kampung Bandan, eks rumah jabatan DPR Kalibata) dan preseden Hunian Manggarai dengan sumber berita di aplikasi.</li>
        <li>Batas harga rusun subsidi: Kepmen PKP No. 23/KPTS/M/2026. Batas penghasilan MBR: Permen PKP No. 5/2025. Rumah tapak subsidi Jabodetabek: BP Tapera.</li>
        <li>Pasar perkantoran non-CBD Jakarta Selatan: CBRE Research Q1 2026.</li>
        <li>Sewa apartemen pasar Jakarta Selatan (iklan 2026) sebagai pembanding tarif sewa: ±Rp 75–200 ribu/m²/bulan.</li>
      </ul>
    </article>
  );
}
