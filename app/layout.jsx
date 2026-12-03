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
            <img src="/logo.webp" width="34" height="34" alt="" />
            <span>HUNIKITA <small>Hunian Dekat Kerja</small></span>
          </Link>
          <Nav />
        </header>
        <div className="proto"><b>PROTOTYPE</b> - bukan layanan resmi. <Link href="/kebijakan#ketentuan">Ketentuan</Link> · <Link href="/kebijakan#bantuan">Bantuan</Link></div>
        {children}
      </body>
    </html>
  );
}
