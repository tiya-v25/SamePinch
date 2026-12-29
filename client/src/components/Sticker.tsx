/** A word with a thick white edge, so it reads on any colour. Long phrases break over two lines. */
export function Sticker({ text, className = '' }: { text: string; className?: string }) {
  const lines = text.length > 9 && text.includes(' ') ? text.split(' ') : [text];
  const longest = Math.max(...lines.map((l) => [...l].length));
  return (
    <svg className={`sticker ${className}`} style={{ '--n': longest, height: `${lines.length * 0.95 + 0.25}em` } as React.CSSProperties} role="img" aria-label={text}>
      {lines.map((line, i) => <text key={i} x="50%" y={`${0.92 + i * 0.95}em`}>{line}</text>)}
    </svg>
  );
}
