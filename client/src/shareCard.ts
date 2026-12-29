import type { MeView, Wrapped } from '../../shared/types.ts';
import { overlap } from './components/Eclipse.tsx';

const INK = '#14174d';
const load = (src: string) => new Promise<HTMLImageElement>((done, fail) => { const img = new Image(); img.onload = () => done(img); img.onerror = fail; img.src = src; });

/** The two faces are already on the page as SVG, so borrow them from there. */
function faceImage(svg: Element) {
  const copy = svg.cloneNode(true) as SVGElement;
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', '400');
  copy.setAttribute('height', '400');
  copy.setAttribute('style', `color:${INK}`);
  return load(`data:image/svg+xml,${encodeURIComponent(copy.outerHTML)}`);
}

/** Draws the "office twin" card as a 1080x1350 image, ready for a story or the team chat. */
export async function shareCard(me: MeView, w: Wrapped): Promise<'shared' | 'saved'> {
  await Promise.all([document.fonts.load('400 60px Modak'), document.fonts.load('800 60px "Baloo 2"')]);
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const c = canvas.getContext('2d')!;
  const text = (value: string, x: number, y: number, size: number, max: number, { color = INK, align = 'center' as CanvasTextAlign, font = '800', family = '"Baloo 2"' } = {}) => {
    c.fillStyle = color;
    c.textAlign = align;
    do c.font = `${font} ${size}px ${family}`; while (c.measureText(value).width > max && (size -= 2) > 24);
    c.fillText(value, x, y);
  };
  const shout = { font: '400', family: 'Modak' };
  const circle = (x: number, y: number, r: number) => { c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); };

  c.fillStyle = '#fff';
  c.fillRect(0, 0, 1080, 1350);
  text(w.twin ? 'My office twin' : w.vibe.title, 540, 185, 150, 980, shout);

  const match = w.twin?.match ?? 0;
  const r = 262;
  const y = 500;
  const half = (1 - overlap(Math.min(match, 97))) * r;
  const style = getComputedStyle(document.documentElement);
  const faces = [...document.querySelectorAll('.twin .features')];
  for (const [i, x, color, dots] of [[1, 540 + half, '#e0156e', '--dots-them'], [0, 540 - half, '#ffc21a', '--dots-you']] as const) {
    const url = style.getPropertyValue(dots).match(/url\("?(.+?)"?\)/)?.[1];
    const shading = url && await load(url);
    c.save();
    circle(x, y, r);
    c.clip();
    c.fillStyle = color;
    c.fillRect(x - r, y - r, r * 2, r * 2);
    if (shading) c.drawImage(shading, x - r, y - r, r * 2, r * 2);
    if (i === 0) { // red, only where the two overlap
      c.fillStyle = '#e0100b';
      circle(540 + half, y, r);
      c.fill();
    }
    c.restore();
  }
  for (const [i, x] of [[0, 540 - half - 70], [1, 540 + half + 70]] as const) if (faces[i]) c.drawImage(await faceImage(faces[i]), x - 125, y - 165, 250, 250);

  if (w.twin) {
    c.fillStyle = INK;
    c.beginPath();
    c.roundRect(540 - 130, y + 140, 260, 100, 50);
    c.fill();
    text(`${match}%`, 540, y + 214, 74, 230, { color: '#fff' });
    text(me.name, 40, 850, 66, 480, { align: 'left' });
    text(w.twin.name, 1040, 850, 66, 480, { align: 'right', color: '#e0156e' });
    text(w.twin.agreements[0] ? w.twin.agreements[0] : match >= 50 ? 'We think alike. Nobody planned this.' : 'As close as anyone got to my brain.', 540, 950, 50, 980);
  }

  c.fillStyle = '#ffc21a';
  c.fillRect(0, 1015, 1080, 335);
  text(w.vibe.title, 50, 1140, 118, 980, { ...shout, align: 'left' });
  text(w.vibe.line, 50, 1205, 42, 980, { align: 'left', font: '700' });
  text('Same Pinch!', 50, 1305, 62, 500, { ...shout, align: 'left' });
  if (w.pinches) text(w.pinches === 1 ? '1 same pinch' : `${w.pinches} same pinches`, 1030, 1302, 42, 460, { align: 'right', font: '700' });

  const blob = await new Promise<Blob>((done) => canvas.toBlob((b) => done(b!), 'image/png'));
  const file = new File([blob], 'my-office-twin.png', { type: 'image/png' });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    await navigator.share({ files: [file] });
    return 'shared';
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 5000);
  return 'saved';
}
