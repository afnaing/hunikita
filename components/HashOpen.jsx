'use client';
import { useEffect } from 'react';

/** Membuka kartu <details> yang id-nya ada di URL (#ketentuan, #bantuan, …) lalu menggulir ke sana. */
export default function HashOpen() {
  useEffect(() => {
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1)); if (!id) return;
      const el = document.getElementById(id); if (!el) return;
      if (el.tagName === 'DETAILS') el.open = true;
      requestAnimationFrame(() => el.scrollIntoView({ behavior: 'smooth', block: 'start' }));
    };
    go(); addEventListener('hashchange', go);
    return () => removeEventListener('hashchange', go);
  }, []);
  return null;
}
