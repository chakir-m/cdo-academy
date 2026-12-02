import qrcode from 'qrcode-generator';

/** A QR code drawn as SVG (works in print and in both themes: always dark modules on white). */
export function QR({ text, size = 96, label }: { text: string; size?: number; label?: string }) {
  const q = qrcode(0, 'M');
  q.addData(text);
  q.make();
  const n = q.getModuleCount(); const m = 2; const w = n + m * 2;
  let d = '';
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) d += `M${c + m} ${r + m}h1v1h-1z`;
  return (
    <svg role="img" aria-label={label ?? text} width={size} height={size} viewBox={`0 0 ${w} ${w}`} shapeRendering="crispEdges" className="rounded bg-white">
      <rect width={w} height={w} fill="#fff" /><path d={d} fill="#111" />
    </svg>
  );
}
