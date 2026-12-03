'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
export default function Nav() {
  const p = usePathname();
  const L = [['/', 'Cari hunian'], ['/kebijakan', 'Di balik HUNIKITA'], ['/asumsi', 'Asumsi & data']];
  return <nav className="nav">{L.map(([h, t]) => <Link key={h} href={h} className={p === h ? 'on' : ''}>{t}</Link>)}</nav>;
}
