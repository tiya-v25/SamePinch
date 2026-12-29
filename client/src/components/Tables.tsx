import type { RankRow, TeamRow } from '../../../shared/types.ts';
import { Face } from './Face.tsx';

/** With a cut, a line shows who would play the final if the game stopped now. */
export function Leaderboard({ rows, meId, title = 'Top of the table', cut = 0 }: { rows: RankRow[]; meId?: string; title?: string; cut?: number }) {
  if (!rows.length) return null;
  return (
    <section className="table">
      <h2>{title}</h2>
      <ol>
        {rows.map((r, i) => (
          <li key={r.id} className={`row${r.id === meId ? ' row-me' : ''}${cut && i === cut - 1 && i < rows.length - 1 ? ' row-cut' : ''}`}>
            <b>{r.rank}</b><Face n={r.face} who={r.id === meId ? 'you' : 'them'} /><span>{r.name}<small>{r.team}</small></span><b>{r.score.toLocaleString('en-IN')}</b>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function TeamTable({ rows }: { rows: TeamRow[] }) {
  if (!rows.length) return null;
  const best = Math.max(1, rows[0].average);
  return (
    <section className="table">
      <h2>Departments, by average</h2>
      <ol>
        {rows.map((t) => (
          <li key={t.team} className="team-row">
            <span>{t.team}<small>{t.members} people</small></span><b>{t.average.toLocaleString('en-IN')}</b>
            <i style={{ width: `${(100 * t.average) / best}%` }} />
          </li>
        ))}
      </ol>
    </section>
  );
}
