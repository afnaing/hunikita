export function FloorPlan({ t }) {
  const per = { 21: 12, 36: 8, 45: 6 }[t], W = 320, H = 180, top = per / 2, uw = (W - 20) / top, ox = W + 40;
  const plate = (x, lbl) => (<g><rect x={x + 10} y="20" width={W - 20} height={H - 50} rx="6" fill="#fff" stroke="#c9d0da" strokeWidth="2" /><rect x={x + W / 2 - 34} y={20 + (H - 50) / 2 - 22} width="68" height="44" fill="#c9d0da" /><text x={x + W / 2} y={20 + (H - 50) / 2 + 4} textAnchor="middle" fontSize="11">inti gedung</text><text x={x + 10} y={H - 8} fontSize="13" fontWeight="700">{lbl}</text></g>);
  const desks = [];
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = 28 + i * 30, y = 32 + j * 38; if (x > W / 2 - 50 && x < W / 2 + 30 && j === 1) continue; desks.push(<rect key={i + '-' + j} x={x} y={y} width="20" height="10" rx="2" fill="#5b6270" opacity=".45" />); }
  const units = [];
  for (let i = 0; i < top; i++) { units.push(<rect key={'a' + i} x={ox + 10 + i * uw} y="20" width={uw} height="42" fill={i === 0 ? '#f6b3b0' : '#fde3e2'} stroke="#c9d0da" />); units.push(<rect key={'b' + i} x={ox + 10 + i * uw} y={H - 72} width={uw} height="42" fill="#fde3e2" stroke="#c9d0da" />); }
  return (<svg viewBox={`0 0 ${2 * W + 40} ${H}`} role="img" aria-label="Ilustrasi lantai sebelum dan sesudah alih fungsi">{plate(0, 'Sebelum: lantai kantor')}{desks}<path d={`M${W + 2},${H / 2 - 10}h22l-7-7m7,7-7,7`} stroke="#e6261f" strokeWidth="3" fill="none" />{plate(ox, `Sesudah: Tipe ${t} · ${per} unit/lantai`)}{units}<text x={ox + W / 2} y={20 + (H - 50) / 2 + 30} textAnchor="middle" fontSize="10" fill="#5b6270">koridor</text></svg>);
}
export function UnitPlan({ t }) {
  const R = { 21: [['Ruang tidur & keluarga', 0, 0, 6, 4], ['Dapur', 0, 4, 3, 2], ['KM', 3, 4, 3, 2]], 36: [['Kamar 1', 0, 0, 3, 3], ['Kamar 2', 3, 0, 3, 3], ['Ruang keluarga', 0, 3, 4, 3], ['Dapur', 4, 3, 2, 1.6], ['KM', 4, 4.6, 2, 1.4]], 45: [['Kamar 1', 0, 0, 3, 3], ['Kamar 2', 3, 0, 3, 3], ['Kamar 3', 6, 0, 2, 3], ['Ruang keluarga', 0, 3, 5, 3], ['Dapur', 5, 3, 3, 1.6], ['KM', 5, 4.6, 3, 1.4]] }[t];
  const cols = t === 45 ? 8 : 6, s = 200 / cols;
  return (<svg viewBox={`0 0 ${cols * s + 20} ${6 * s + 40}`} role="img" aria-label={`Denah ilustrasi tipe ${t}`}>{R.map(([n, x, y, w, h]) => (<g key={n}><rect x={10 + x * s} y={10 + y * s} width={w * s} height={h * s} fill="#fff" stroke="#121418" strokeWidth="2" /><text x={10 + (x + w / 2) * s} y={14 + (y + h / 2) * s} textAnchor="middle" fontSize={t === 21 ? 13 : 11}>{n}</text></g>))}<text x="10" y={6 * s + 32} fontSize="13" fontWeight="700">Denah ilustrasi Tipe {t} ({t} m²)</text></svg>);
}
