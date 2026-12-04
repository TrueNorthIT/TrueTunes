import { useId, type CSSProperties } from 'react';
import { useImage } from '../../../hooks/useImage';
import { monthName } from '../primitives/format';
import {
  biggestOvertake,
  truncate,
  clampRank,
  initials,
  linePath,
  linearScale,
  rankRows,
  runs,
  xPositions,
  type Race,
} from './chartMath';
import s from './charts.module.css';
import { useWidth } from './useWidth';

interface Props {
  race: Race;
  active: boolean;
  reducedMotion: boolean;
}

const SHAPES = ['circle', 'square', 'diamond', 'up', 'down'] as const;
const DASHES = ['', s.d1, s.d2, s.d3, ''];
const BADGE_R = 15;
const num = (n: number) => n.toFixed(1);
const vars = (o: Record<string, string | number>) => o as CSSProperties;

function Marker({
  shape,
  x,
  y,
  className,
  style,
}: {
  shape: (typeof SHAPES)[number];
  x: number;
  y: number;
  className: string;
  style: CSSProperties;
}) {
  const r = 6;
  if (shape === 'circle') return <circle className={className} style={style} cx={x} cy={y} r={r} />;
  if (shape === 'square')
    return (
      <rect className={className} style={style} x={x - r + 1} y={y - r + 1} width={2 * r - 2} height={2 * r - 2} />
    );
  const pts =
    shape === 'diamond'
      ? [
          [x, y - r - 1],
          [x + r + 1, y],
          [x, y + r + 1],
          [x - r - 1, y],
        ]
      : shape === 'up'
        ? [
            [x, y - r - 1],
            [x + r + 1, y + r],
            [x - r - 1, y + r],
          ]
        : [
            [x - r - 1, y - r],
            [x + r + 1, y - r],
            [x, y + r + 1],
          ];
  return <polygon className={className} style={style} points={pts.map((p) => `${num(p[0])},${num(p[1])}`).join(' ')} />;
}

/** The picture (or initials) at the end of a line, in a ring of the artist's colour. */
function Badge({
  name,
  imageUrl,
  x,
  y,
  clipId,
  className,
  style,
}: {
  name: string;
  imageUrl: string | null;
  x: number;
  y: number;
  clipId: string;
  className: string;
  style: CSSProperties;
}) {
  const src = useImage(imageUrl);
  return (
    <g className={className} style={style}>
      <circle className={s.badgeBg} cx={x} cy={y} r={BADGE_R} />
      {src ? (
        <>
          <clipPath id={clipId}>
            <circle cx={x} cy={y} r={BADGE_R - 2} />
          </clipPath>
          <image
            href={src}
            x={x - BADGE_R}
            y={y - BADGE_R}
            width={BADGE_R * 2}
            height={BADGE_R * 2}
            clipPath={`url(#${clipId})`}
            preserveAspectRatio="xMidYMid slice"
          />
        </>
      ) : (
        <text className={s.initialsText} x={x} y={y + 4.5} textAnchor="middle">
          {initials(name)}
        </text>
      )}
    </g>
  );
}

/** The top five artists' monthly ranks as a league-table bump chart. Rank 1 is at the top; a month with no rank is a gap. */
export function ArtistRaceChart({ race, active, reducedMotion }: Props) {
  const uid = useId().replace(/:/g, '');
  const [ref, width] = useWidth(560);
  const compact = width < 420;
  const n = race.months.length;
  const rows = rankRows(race);
  const rowH = compact ? 32 : 34;
  const m = { l: 34, r: 52, t: 22, b: 34 };
  const H = m.t + (rows - 1) * rowH + m.b;
  const plotW = Math.max(100, width - m.l - m.r);
  const xs = xPositions(n, m.l + 10, m.l + plotW);
  const y = linearScale(1, rows, m.t, m.t + (rows - 1) * rowH);
  const deep = race.artists.some((a) => a.ranks.some((r) => r != null && r > rows));
  const over = biggestOvertake(race);
  const play = active && !reducedMotion;
  const slotW = plotW / Math.max(1, n - 1);
  const monthLabel = (i: number) => monthName(race.months[i]).slice(0, slotW >= 34 ? 3 : 1);
  const title = 'Top five artists, rank by month';
  const top = race.artists[0]?.artist;

  const caption = over
    ? `Biggest overtake: ${truncate(over.artist, 20)} went from #${over.from} to #${over.to} in ${monthName(race.months[over.at])}${over.passed ? `, past ${truncate(over.passed, 20)}` : ''}.`
    : top
      ? `No big overtakes: ${top} led the way.`
      : '';

  return (
    <div ref={ref} className={`${s.sheet} ${s.printout}`} data-play={play}>
      <p className={s.tableHead}>Monthly standings, {race.months.length} rounds</p>
      <svg
        className={s.svg}
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-labelledby={`${uid}t ${uid}d`}
        focusable="false"
      >
        <title id={`${uid}t`}>{title}</title>
        <desc id={`${uid}d`}>{caption} Rank 1 is at the top. The full ranks are in the table below the chart.</desc>

        {Array.from({ length: rows }, (_, k) => k + 1).map((r) => (
          <g key={r}>
            {r % 2 === 0 && (
              <rect className={s.stripe} x={m.l - 4} y={y(r) - rowH / 2} width={plotW + 14} height={rowH} />
            )}
            <text className={s.axisText} x={m.l - 10} y={y(r) + 4.5} textAnchor="end" aria-hidden="true">
              {r === rows && deep ? `${r}+` : r}
            </text>
          </g>
        ))}
        {race.months.map((mo, i) => (
          <g key={mo}>
            <line className={s.gridLine} x1={xs[i]} x2={xs[i]} y1={y(1) - rowH / 2} y2={y(rows) + rowH / 2} />
            <text className={s.axisText} x={xs[i]} y={y(rows) + rowH / 2 + 17} textAnchor="middle" aria-hidden="true">
              {monthLabel(i)}
            </text>
          </g>
        ))}

        {race.artists.map((a, k) => {
          const c = k % 5;
          const ranks = a.ranks.map((r) => (r == null ? null : clampRank(r, rows)));
          const parts = runs(ranks, xs, y);
          const pts = parts.flat();
          const last = pts[pts.length - 1];
          const base = k * 160;
          const endsAtEnd = last && last.i === n - 1;
          return (
            <g key={a.artist} className={s[`c${c}`]}>
              {parts.map((r) =>
                DASHES[c] ? (
                  <path
                    key={r[0].i}
                    className={`${s.raceLine} ${DASHES[c]} ${s.fade}`}
                    style={vars({ '--d': `${base}ms` })}
                    d={linePath(r)}
                  />
                ) : (
                  <path
                    key={r[0].i}
                    className={`${s.raceLine} ${s.draw}`}
                    style={vars({ '--d': `${base}ms` })}
                    pathLength={1}
                    d={linePath(r)}
                  />
                )
              )}
              {pts.map((p) => (
                <Marker
                  key={p.i}
                  shape={SHAPES[c]}
                  x={p.x}
                  y={p.y}
                  className={`${s.marker} ${s.pop}`}
                  style={vars({ '--i': p.i, '--d': `${base}ms` })}
                />
              ))}
              {last && (
                <Badge
                  name={a.artist}
                  imageUrl={a.imageUrl}
                  x={last.x + (endsAtEnd ? 24 : 0)}
                  y={last.y}
                  clipId={`${uid}c${k}`}
                  className={s.fade}
                  style={vars({ '--d': `${base}ms` })}
                />
              )}
            </g>
          );
        })}

        {over && (
          <circle
            className={`${s.ring} ${s.fade}`}
            style={vars({ '--d': '700ms' })}
            cx={xs[over.at]}
            cy={y(clampRank(over.to, rows))}
            r={12}
          />
        )}
      </svg>

      <ul className={s.key}>
        {race.artists.map((a, k) => (
          <li key={a.artist} className={`${s.keyItem} ${s[`c${k % 5}`]}`}>
            <svg className={s.swatch} viewBox="0 0 38 12" aria-hidden="true">
              <line className={`${s.raceLine} ${DASHES[k % 5]}`} x1="3" x2="35" y1="6" y2="6" />
            </svg>
            <span className={s.keyName} title={a.artist}>
              {a.artist}
            </span>
          </li>
        ))}
      </ul>
      {caption && <p className={s.note}>{caption}</p>}

      <div className={s.srOnly}>
        <table>
          <caption>{title}. Rank 1 is the most queued that month; a dash means not ranked.</caption>
          <thead>
            <tr>
              <th scope="col">Artist</th>
              {race.months.map((mo) => (
                <th key={mo} scope="col">
                  {monthName(mo)}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {race.artists.map((a) => (
              <tr key={a.artist}>
                <th scope="row">{a.artist}</th>
                {race.months.map((mo, i) => (
                  <td key={mo}>{a.ranks[i] == null ? '-' : `#${a.ranks[i]}`}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
