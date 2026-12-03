'use client';
import dynamic from 'next/dynamic';
const App = dynamic(() => import('@/components/App'), { ssr: false, loading: () => <div style={{ padding: 30, color: '#5b6270' }}>Memuat peta…</div> });
export default function AppLoader() { return <App />; }
