import { useId, type CSSProperties } from 'react';
import { formatCount, monthName } from '../primitives/format';
import {
  alignMonths,
  linePath,
  linearScale,
  niceAxis,
  peakIndex,
  runs,
  sharesOf,
  wobble,
  xPositions,
  type MonthPoint,
} from './chartMath';
import s from './charts.module.css';
import { useWidth } from './useWidth';

interface Props {
  /** The office's months. In the personal chart these set the months shown. */
  office: MonthPoint[];
  /** The person's months. Given: the personal chart (shares, two lines). Absent: the office bar chart. */
  mine?: MonthPoint[];
  /** The Post-it on the peak month: [line 1, line 2]. */
  note: readonly [string, string];
  active: boolean;
  reducedMotion: boolean;
}

const short = (ym: string) => monthName(ym).slice(0, 3);
const pct = (v: number) => `${v >= 10 ? Math.round(v) : Math.round(v * 10) / 10}%`;
const delay = (ms: number) => ({ '--d': `${ms}ms` }) as CSSProperties;
const idx = (i: number) => ({ '--i': i }) as CSSProperties;

/** A hand-drawn-looking rectangle outline (deterministic wobble), for the marker-pen bars. */
function barPath(x: number, y: number, w: number, h: number, i: number): string {
  const j = (k: number) => wobble(i, k, 1.4);
  const x0 = x + j(1);
  const x1 = x + w + j(2);
  const y0 = y + j(3);
  const yb = y + h;
  return `M${x0.toFixed(1)},${yb.toFixed(1)} L${(x0 + j(4)).toFixed(1)},${y0.toFixed(1)} L${x1.toFixed(1)},${(y0 + j(5)).toFixed(1)} L${(x1 + j(6)).toFixed(1)},${yb.toFixed(1)} Z`;
}

/**
 * Queues per month on squared paper. Office: marker-pen bars in queues. Personal: two lines on one axis, each as its
 * share of its own year (the office's queue counts are a different size, so counts on one axis would flatten you).
 */
export function MonthChart({ office, mine, note, active, reducedMotion }: Props) {
  const uid = useId();
  const [ref, width] = useWidth(560);
  const compact = width < 420;
  const n = office.length;
  const personal = !!mine;
  const mineCounts = mine ? alignMonths(office, mine) : null;
  const values = mineCounts ? sharesOf(mineCounts) : office.map((m) => m.queues);
  const officeShares = sharesOf(office.map((m) => m.queues));

  const H = compact ? 270 : 300;
  const m = { l: personal ? 46 : 44, r: 14, t: 58, b: 34 };
  const plotW = Math.max(120, width - m.l - m.r);
  const plotH = H - m.t - m.b;
  const axis = niceAxis(Math.max(...values, ...(personal ? officeShares : [0])), 4);
  const y = linearScale(0, axis.top, m.t + plotH, m.t);
  const slot = plotW / n;
  const xs = xPositions(n, m.l + slot / 2, m.l + plotW - slot / 2);
  const peak = peakIndex(values);
  const monthLabel = (i: number) => (slot >= 34 ? short(office[i].month) : monthName(office[i].month).slice(0, 1));
  const tick = (v: number) => (personal ? `${v}%` : formatCount(v));

  // The Post-it sits in the top margin; its arrow points at the peak.
  const noteW = Math.round(Math.max(note[0].length, note[1].length) * 7.9 + 18);
  const noteX = Math.min(Math.max(xs[peak] - noteW / 2, m.l), width - m.r - noteW);
  const noteY = 4;
  const noteH = 40;
  const tipY = y(values[peak]) - (personal ? 9 : 4);
  const arrowX = Math.min(Math.max(xs[peak], noteX + 10), noteX + noteW - 10);

  const peakText = personal
    ? `${monthName(office[peak].month)}, ${formatCount(mineCounts?.[peak] ?? 0)} queues`
    : `${monthName(office[peak].month)}, ${formatCount(office[peak].queues)} queues`;
  const title = personal ? 'Your queues each month against the office' : 'Office queues each month';
  const desc = `${peakText} was the busiest month${personal ? ' for you' : ''}.`;
  const play = active && !reducedMotion;

  const youRuns = runs(values, xs, y);
  const officeRuns = personal ? runs(officeShares, xs, y) : [];

  return (
    <div ref={ref} className={`${s.sheet} ${s.flip}`} data-play={play}>
      <p className={s.caption}>
        {personal ? "Share of each year's queues, by month" : 'Queues per month, whole office'}
      </p>
      <svg
        className={s.svg}
        viewBox={`0 0 ${width} ${H}`}
        role="img"
        aria-labelledby={`${uid}t ${uid}d`}
        focusable="false"
      >
        <title id={`${uid}t`}>{title}</title>
        <desc id={`${uid}d`}>{desc} The full values are in the table below the chart.</desc>

        {axis.ticks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? s.axisLine : s.gridLine} x1={m.l} x2={m.l + plotW} y1={y(t)} y2={y(t)} />
            <text className={s.axisText} x={m.l - 6} y={y(t) + 4} textAnchor="end" aria-hidden="true">
              {tick(t)}
            </text>
          </g>
        ))}
        <line className={s.axisLine} x1={m.l} x2={m.l} y1={m.t} y2={m.t + plotH} />

        {!personal &&
          office.map((o, i) => {
            const bw = Math.max(10, Math.min(46, slot * 0.64));
            const top = y(o.queues);
            return (
              <path
                key={o.month}
                className={`${s.bar} ${i === peak ? s.barPeak : ''} ${s.grow}`}
                style={idx(i)}
                d={barPath(xs[i] - bw / 2, top, bw, m.t + plotH - top, i)}
              >
                <title>{`${monthName(o.month)}: ${formatCount(o.queues)} queues`}</title>
              </path>
            );
          })}

        {personal && (
          <>
            {officeRuns.map((r) => (
              <path key={`o${r[0].i}`} className={`${s.officeLine} ${s.drawDashed}`} d={linePath(r)} />
            ))}
            {officeRuns.flat().map((p) => (
              <circle
                key={`od${p.i}`}
                className={`${s.officeDot} ${s.pop}`}
                style={{ ...idx(p.i), ...delay(0) }}
                cx={p.x}
                cy={p.y}
                r={3.5}
              />
            ))}
            {youRuns.map((r) => (
              <path key={`y${r[0].i}`} className={`${s.youLine} ${s.draw}`} pathLength={1} d={linePath(r)} />
            ))}
            {youRuns.flat().map((p) => (
              <circle
                key={`yd${p.i}`}
                className={`${s.youDot} ${s.pop}`}
                style={{ ...idx(p.i), ...delay(0) }}
                cx={p.x}
                cy={p.y}
                r={p.i === peak ? 7 : 5}
              >
                <title>{`${monthName(office[p.i].month)}: ${formatCount(mineCounts?.[p.i] ?? 0)} of yours (${pct(values[p.i])} of your year), office ${pct(officeShares[p.i])} of its year`}</title>
              </circle>
            ))}
          </>
        )}

        {/* Month labels. */}
        {office.map((o, i) => (
          <text
            key={o.month}
            className={s.axisText}
            x={xs[i]}
            y={m.t + plotH + 20}
            textAnchor="middle"
            aria-hidden="true"
          >
            {monthLabel(i)}
          </text>
        ))}

        {/* The cheeky Post-it on the peak. */}
        <g className={s.fade} style={delay(0)}>
          <path className={s.noteArrow} d={`M${arrowX},${noteY + noteH} L${xs[peak]},${tipY}`} />
          <g transform={`rotate(-1.5 ${noteX + noteW / 2} ${noteY + noteH / 2})`}>
            <rect className={s.notePaper} x={noteX} y={noteY} width={noteW} height={noteH} />
            <text className={s.noteText} x={noteX + 8} y={noteY + 16}>
              {note[0]}
            </text>
            <text className={s.noteText} x={noteX + 8} y={noteY + 33}>
              {note[1]}
            </text>
          </g>
        </g>
      </svg>

      {personal && (
        <ul className={s.key} aria-hidden="true">
          <li className={s.keyItem}>
            <svg className={s.swatch} viewBox="0 0 38 12">
              <line className={s.youLine} x1="3" x2="35" y1="6" y2="6" />
            </svg>
            You
          </li>
          <li className={s.keyItem}>
            <svg className={s.swatch} viewBox="0 0 38 12">
              <line className={s.officeLine} x1="3" x2="35" y1="6" y2="6" />
            </svg>
            The office
          </li>
        </ul>
      )}

      <div className={s.srOnly}>
        <table>
          <caption>{title}</caption>
          <thead>
            <tr>
              <th scope="col">Month</th>
              <th scope="col">{personal ? 'Your queues' : 'Office queues'}</th>
              {personal && <th scope="col">Your share of your year</th>}
              {personal && <th scope="col">Office share of its year</th>}
            </tr>
          </thead>
          <tbody>
            {office.map((o, i) => (
              <tr key={o.month}>
                <th scope="row">{monthName(o.month)}</th>
                <td>{formatCount(personal ? (mineCounts?.[i] ?? 0) : o.queues)}</td>
                {personal && <td>{pct(values[i])}</td>}
                {personal && <td>{pct(officeShares[i])}</td>}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
