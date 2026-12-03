import './globals.css';
import 'maplibre-gl/dist/maplibre-gl.css';
import '@fontsource-variable/figtree';
import Link from 'next/link';
import Nav from '@/components/Nav';


export const metadata = { title: 'HUNIKITA – Hunian Dekat Kerja', description: 'Prototipe layanan hunian terjangkau dekat tempat kerja di Jakarta' };
export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#ffffff' };

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <header className="top">
          <Link className="logo" href="/">
            <svg width="32" height="32" viewBox="0 0 34 34" aria-hidden="true"><path d="M3 24h9l6-12h13" fill="none" stroke="#e6261f" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" /><circle cx="12" cy="24" r="4.5" fill="#fff" stroke="#121418" strokeWidth="2.5" /><rect x="24" y="6" width="9" height="9" rx="2" fill="#121418" /></svg>
            <span>HUNIKITA <small>Hunian Dekat Kerja</small></span>
          </Link>
          <Nav />
        </header>
        <div className="proto">PROTOTYPE - bukan layanan resmi. Gedung kandidat bersifat ilustratif; status hunian gedung tidak diketahui.</div>
        {children}
      </body>
    </html>
  );
}
