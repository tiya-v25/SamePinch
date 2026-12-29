import { useMemo } from 'react';
import QRCode from 'qrcode';

export const joinUrl = (code: string) => `${location.origin}/r/${code}`;

export function Qr({ code }: { code: string }) {
  const { path, size } = useMemo(() => {
    const { modules } = QRCode.create(joinUrl(code), { errorCorrectionLevel: 'M' });
    let d = '';
    for (let y = 0; y < modules.size; y++) for (let x = 0; x < modules.size; x++) if (modules.get(y, x)) d += `M${x} ${y}h1v1h-1z`;
    return { path: d, size: modules.size };
  }, [code]);
  return (
    <svg className="qr" viewBox={`-2 -2 ${size + 4} ${size + 4}`} role="img" aria-label={`QR code to join game ${code}`} shapeRendering="crispEdges">
      <rect x="-2" y="-2" width={size + 4} height={size + 4} fill="#fff" /><path d={path} fill="#14174d" />
    </svg>
  );
}
