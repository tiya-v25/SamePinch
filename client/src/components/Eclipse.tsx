/**
 * The heart of the look, at every size. You are yellow, they are pink, and red only ever appears
 * where two people overlap. It's a real chart: the closer the two words, the bigger the overlap.
 */
export function overlap(close: number | null) {
  if (close === null) return 0.02;
  return close >= 100 ? 1 : 0.04 + 0.7 * (close / 100);
}

/** CSS variables for anything that draws two circles: how much they overlap, and whether they've fully met. */
export const meet = (close: number | null) => ({ '--o': overlap(close), '--full': close !== null && close >= 100 ? 1 : 0 }) as React.CSSProperties;

export function Eclipse({ close, children }: { close: number | null; children?: React.ReactNode }) {
  return (
    <span className={close === 100 ? 'eclipse eclipse-full' : 'eclipse'} style={meet(close)}>
      <i className="e-them" /><i className="e-you"><i className="e-both" /></i>
      {children !== undefined && <b>{children}</b>}
    </span>
  );
}
