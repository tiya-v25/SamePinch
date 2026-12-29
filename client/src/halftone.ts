/**
 * The shading on the big circles is printed dots, like an old matchbox label: small dots where
 * the light falls, big ones in the shadow. Drawn once at startup and used as a background image.
 */
function dots(color: string, lean: number): Promise<string> {
  const size = 900;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const c = canvas.getContext('2d')!;
  c.fillStyle = color;
  const step = size / 38;
  for (let row = 0; row * step * 0.866 < size; row++) {
    for (let col = 0; col * step < size; col++) {
      const x = (col + (row % 2) / 2) * step;
      const y = row * step * 0.866;
      const dx = x / size - 0.5;
      const dy = y / size - 0.5;
      const fromCentre = Math.hypot(dx, dy) * 2;
      const shade = (dx * lean * 0.75 + dy * 0.65) * 1.7 + fromCentre * 0.55 - 0.44;
      if (shade <= 0 || fromCentre > 1.02) continue;
      c.beginPath();
      c.arc(x, y, step * Math.min(0.62, 0.75 * shade), 0, Math.PI * 2);
      c.fill();
    }
  }
  return new Promise((done) => canvas.toBlob((blob) => done(`url(${URL.createObjectURL(blob!)})`)));
}

export async function printHalftones() {
  const root = document.documentElement.style;
  root.setProperty('--dots-you', await dots('#f59a00', -1));
  root.setProperty('--dots-them', await dots('#b0064e', 1));
}
