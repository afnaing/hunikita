'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const L = [['/', 'Cari hunian', 'Cek kelayakan, lokasi, dan simulasi cicilan'], ['/kebijakan', 'Di balik HUNIKITA', 'Masalah, regulasi, dan alur layanan'], ['/asumsi', 'Asumsi & data', 'Angka yang dipakai dan sumbernya']];

export default function Nav() {
  const p = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [p]);
  useEffect(() => { if (!open) return; const k = (e) => e.key === 'Escape' && setOpen(false); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, [open]);
  return (
    <>
      <nav className="nav" aria-label="Menu utama">{L.map(([h, t]) => <Link key={h} href={h} className={p === h ? 'on' : ''}>{t}</Link>)}</nav>
      <button className="badge" onClick={() => setOpen(true)} aria-label="Prototipe, bukan layanan resmi. Buka Ketentuan dan Bantuan"><b>PROTOTYPE</b><small>bukan layanan resmi</small></button>
      <button className="menu" onClick={() => setOpen(true)} aria-label="Buka menu" aria-expanded={open}>
        <svg width="22" height="22" viewBox="0 0 22 22" aria-hidden="true"><path d="M3 6h16M3 11h16M3 16h16" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
      </button>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={'drawer' + (open ? ' open' : '')} aria-hidden={!open} aria-label="Menu">
        <div className="dhead"><b>Menu</b><button onClick={() => setOpen(false)} aria-label="Tutup menu">✕</button></div>
        {L.map(([h, t, d]) => <Link key={h} href={h} className={p === h ? 'on' : ''} tabIndex={open ? 0 : -1}><b>{t}</b><small>{d}</small></Link>)}
        <p className="dproto"><b>PROTOTYPE</b> - bukan layanan resmi. <Link href="/kebijakan#ketentuan" tabIndex={open ? 0 : -1}>Ketentuan</Link> · <Link href="/kebijakan#bantuan" tabIndex={open ? 0 : -1}>Bantuan</Link></p>
        <p className="note">Tugas design thinking · SDG 11 Affordable Housing · Universitas Bakrie</p>
      </aside>
    </>
  );
}
