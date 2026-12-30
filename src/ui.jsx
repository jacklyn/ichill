import React, { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { useApp } from './store.js';
import { STAGES, EQ } from './model.js';

const I = {
  home: 'M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z', bulb: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9V15h7v-1.1A6 6 0 0 0 12 3z', flow: 'M3 7h7a3 3 0 0 1 0 6H8a3 3 0 0 0 0 6h13M18 16l3 3-3 3M14 7h7', bolt: 'M13 2 5 14h6l-1 8 8-12h-6z', box: 'M4 5h16v5H4zM4 14h16v5H4zM7 7.5h.01M7 16.5h.01', clip: 'M9 4h6v3H9zM9 5H5v16h14V5h-4M8 13l3 3 5-6', tool: 'M14.5 6.5a4 4 0 0 0 5 5L11 20a2.8 2.8 0 0 1-4-4l8.500-8.500M19.500 11.500l-3-1-1-3 2.500-2.500a5 5 0 0 0-3.500 1.500', doc: 'M6 3h8l4 4v14H6zM9 12h6M9 16h6M9 8h2', bell: 'M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4', chat: 'M4 5h16v11H10l-5 4v-4H4zM8 9h8M8 12h5', x: 'M6 6l12 12M18 6 6 18', ok: 'M5 12.500l4.500 4.500L19 7', warn: 'M12 4 2.500 20h19zM12 10v4M12 17v.01', info: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8v.01', crit: 'M8 3h8l5 5v8l-5 5H8l-5-5V8zM12 8v5M12 16v.01', next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', ref: 'M20 6v5h-5M4 18v-5h5M5.500 9A7.500 7.500 0 0 1 18 7l2 4M18.500 15A7.500 7.500 0 0 1 6 17l-2-4', plus: 'M12 5v14M5 12h14', cam: 'M4 8h4l2-3h4l2 3h4v11H4zM12 10.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z', more: 'M4 7h16M4 12h16M4 17h16', search: 'M10.500 4a6.500 6.500 0 1 0 0 13 6.500 6.500 0 0 0 0-13zM15.500 15.500 21 21', lock: 'M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3', clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2', down: 'M5 9l7 7 7-7' };
export const Icon = ({ n, s = 18 }) => <svg className="ic" width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={I[n]} /></svg>;
/* Marks output that iChill's models or Willis produced. Never used on telemetry or rule-based alarms. */
export const Ai = ({ s = 16, label = 'AI-generated' }) => <svg className="ai" width={s} height={s} viewBox="0 0 24 24" fill="currentColor" role="img" aria-label={label}><title>{label}</title><path d="M10 3c.9 5.200 2.800 7.100 8 8-5.200.9-7.100 2.800-8 8-.9-5.200-2.800-7.100-8-8 5.200-.9 7.100-2.800 8-8zM19 2c.35 2 1 2.650 3 3-2 .35-2.650 1-3 3-.35-2-1-2.650-3-3 2-.35 2.650-1 3-3z" /></svg>;
export const Ask = ({ q, children }) => { const { ask } = useApp(); return <button type="button" className="ask" onClick={() => ask(q)}><Ai s={15} label="Ask Willis" />{children}</button>; };
export const SEV = { crit: ['Critical', 'crit'], high: ['High', 'warn'], med: ['Medium', 'info'], low: ['Low', 'clock'], ok: ['Normal', 'ok'] };
export const Tag = ({ t = 'mute', i, children }) => <span className={'tag ' + t}>{i && <Icon n={i} s={14} />}{children}</span>;
export const Sev = ({ s }) => <Tag t={s} i={SEV[s][1]}>{SEV[s][0]}</Tag>;
const HT = { Healthy: 'ok', Watch: 'med', Degraded: 'high', 'In maintenance': 'low' };
export const Health = ({ h }) => <Tag t={HT[h]} i={SEV[HT[h]][1]}>{h}</Tag>;
export const Kind = ({ k }) => <span className={'kind' + (['Measured', 'Confirmed'].includes(k) ? ' sure' : '')}>{k}</span>;
export const Prio = ({ s }) => <span className={'prio ' + s}>{['crit', 'high'].includes(s) && <Icon n={SEV[s][1]} s={15} />}{SEV[s][0]}{s === 'crit' || s === 'ok' ? '' : ' priority'}</span>;
export const Stage = ({ n }) => <Tag t={n >= 7 ? 'ok' : n >= 3 && n < 6 ? 'med' : 'mute'}>{STAGES[n]}</Tag>;
export const Btn = ({ p, sm, i, children, why, ...r }) => <button type="button" className={'btn' + (p ? ' p' : '') + (sm ? ' sm' : '')} title={why} {...r}>{i && <Icon n={i} s={16} />}{children}</button>;
export const Card = ({ t, sub, a, ai, children, c = '' }) => <section className={'card ' + c}>{t && <header><div><h2>{ai && <Ai />}{t}</h2>{sub && <p>{sub}</p>}</div>{a}</header>}{children}</section>;
export const EqL = ({ id }) => { const { openEq } = useApp(); return EQ[id] ? <button type="button" className="lnk" onClick={e => { e.stopPropagation(); openEq(id); }}>{id}</button> : <span>{id}</span>; };
export const RecL = ({ id }) => { const { openRec } = useApp(); return <button type="button" className="lnk" onClick={e => { e.stopPropagation(); openRec(id); }}>{id}</button>; };
export const Tabs = ({ v, on, items }) => <div className="tabs" role="tablist">{items.map(([k, l, n]) => <button key={k} role="tab" type="button" aria-selected={v === k} onClick={() => on(k)}>{l}{n != null && <b>{n}</b>}</button>)}</div>;
export const Seg = ({ v, on, items, label }) => <div className="seg" role="group" aria-label={label}>{items.map(([k, l]) => <button key={k} type="button" aria-pressed={v === k} onClick={() => on(k)}>{l}</button>)}</div>;
export const Fld = ({ l, h, children }) => <label className="fld"><span>{l}</span>{children}{h && <small>{h}</small>}</label>;
export const Head = ({ t, sub, children }) => <div className="head"><div><h1>{t}</h1>{sub && <p>{sub}</p>}</div>{children && <div className="acts">{children}</div>}</div>;
export const Stat = ({ l, v, u, n, tone }) => <div className="stat"><span>{l}</span><strong>{v}{u && <i>{u}</i>}</strong>{n && <small className={tone ? 'c-' + tone : ''}>{n}</small>}</div>;
export const Empty = ({ children }) => <p className="empty">{children}</p>;

export function useW(ref) { const [w, set] = useState(640); useLayoutEffect(() => { const ro = new ResizeObserver(e => set(Math.max(240, e[0].contentRect.width))); ro.observe(ref.current); set(Math.max(240, ref.current.clientWidth)); return () => ro.disconnect(); }, []); return w; }
const nice = (a, b, n) => { const r = (b - a) / n, m = Math.pow(10, Math.floor(Math.log10(r))), q = r / m, st = (q < 1.5 ? 1 : q < 3 ? 2 : q < 7 ? 5 : 10) * m, o = []; for (let v = Math.ceil(a / st - 1e-9) * st; v <= b + 1e-9; v += st) o.push(+v.toFixed(6)); return o; };

/* series: [{name,color,pts,dash,step}]; band: {name,pts:[[x,lo,hi]]}; thr: [{y,label}] */
export function Line({ series, band, thr = [], now, xf, yf, unit = '', yl, h = 240, y, zone, label }) {
  const ref = useRef(), W = useW(ref), [hx, setHx] = useState(null), [tbl, setTbl] = useState(false);
  series = series.filter(s => s.pts?.length);
  const xs = series.flatMap(s => s.pts.map(p => p[0])), x0 = Math.min(...xs), x1 = Math.max(...xs);
  const ys = [...series.flatMap(s => s.pts.map(p => p[1])), ...(band ? band.pts.flatMap(p => [p[1], p[2]]) : []), ...thr.map(t => t.y)];
  let a = y ? y[0] : Math.min(...ys), b = y ? y[1] : Math.max(...ys); if (!y) { const p = (b - a || 1) * 0.12; a -= p; b += p; }
  const m = { l: 44, r: 12, t: 22, b: 26 }, X = v => m.l + (v - x0) / (x1 - x0) * (W - m.l - m.r), Y = v => m.t + (b - v) / (b - a) * (h - m.t - m.b);
  const d = (p, st) => p.map((q, i) => i && st ? `H${X(q[0]).toFixed(1)}V${Y(q[1]).toFixed(1)}` : (i ? 'L' : 'M') + X(q[0]).toFixed(1) + ' ' + Y(q[1]).toFixed(1)).join('');
  const near = (p, v) => { let r = null, g = 1e9; for (const q of p) { const z = Math.abs(q[0] - v); if (z < g) { g = z; r = q; } } return g <= (x1 - x0) / 25 ? r : null; };
  const xt = nice(x0, x1, W < 480 ? 3 : 6), tk = hx == null ? [] : series.map(s => [s, near(s.pts, hx)]).filter(z => z[1]), bd = hx != null && band ? near(band.pts, hx) : null;
  const mv = e => { const r = e.currentTarget.getBoundingClientRect(); setHx(Math.max(x0, Math.min(x1, x0 + (e.clientX - r.left - m.l) / (W - m.l - m.r) * (x1 - x0)))); };
  return <div className="chart">
    {yl && <span className="yl">{yl}</span>}
    <div className="leg">{series.map(s => <span key={s.name}><svg width="20" height="8"><line x1="0" x2="20" y1="4" y2="4" stroke={s.color} strokeWidth="2.500" strokeDasharray={s.dash} /></svg>{s.name}</span>)}{band && <span><i className="bsw" />{band.name}</span>}<button type="button" className="lnk" onClick={() => setTbl(!tbl)}>{tbl ? 'Show chart' : 'Show table'}</button></div>
    <div ref={ref} className="plot">
      {tbl ? <div className="scroll" style={{ maxHeight: h }}><table><thead><tr><th>Time</th>{series.map(s => <th key={s.name}>{s.name}</th>)}</tr></thead><tbody>{xt.map(v => <tr key={v}><td>{xf(v)}</td>{series.map(s => { const q = near(s.pts, v); return <td key={s.name}>{q ? yf(q[1]) + ' ' + unit : '–'}</td>; })}</tr>)}</tbody></table></div> :
        <svg width={W} height={h} role="img" aria-label={label} onPointerMove={mv} onPointerDown={mv} onPointerLeave={() => setHx(null)}>
          {now != null && x1 > now && <rect x={X(now)} y={m.t} width={X(x1) - X(now)} height={h - m.t - m.b} fill="var(--fc)" />}
          {zone && zone[0] != null && <rect x={X(Math.max(x0, zone[0]))} y={m.t} width={Math.max(3, X(Math.min(x1, zone[1])) - X(zone[0]))} height={h - m.t - m.b} fill="var(--high-bg)" />}
          {nice(a, b, 4).map(v => <g key={v}><line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} stroke="var(--grid)" /><text x={m.l - 8} y={Y(v) + 4} textAnchor="end">{yf(v)}</text></g>)}
          {xt.map(v => <text key={v} x={X(v)} y={h - 6} textAnchor={X(v) > W - 40 ? 'end' : 'middle'}>{xf(v)}</text>)}
          {band && <path d={'M' + band.pts.map(p => X(p[0]) + ' ' + Y(p[2])).join('L') + 'L' + [...band.pts].reverse().map(p => X(p[0]) + ' ' + Y(p[1])).join('L') + 'Z'} fill="var(--s1)" opacity=".16" />}
          {thr.map(t => <g key={t.label}><line x1={m.l} x2={W - m.r} y1={Y(t.y)} y2={Y(t.y)} stroke="var(--high)" strokeWidth="1.500" strokeDasharray="2 3" /><text className="tl" x={t.r ? W - m.r - 4 : m.l + 6} y={t.r ? Y(t.y) + 16 : Y(t.y) - 6} textAnchor={t.r ? 'end' : 'start'}>{t.label}</text></g>)}
          {series.map(s => <path key={s.name} d={d(s.pts, s.step)} fill="none" stroke={s.color} strokeWidth="2" strokeDasharray={s.dash} strokeLinejoin="round" />)}
          {now != null && x1 > now && <g><line x1={X(now)} x2={X(now)} y1={m.t - 4} y2={h - m.b} stroke="var(--ink)" /><text className="tl" x={X(now)} y={12} textAnchor="middle">Now</text></g>}
          {zone && zone[0] != null && X(zone[0]) - X(now) > 50 && <text className="tl" x={X(zone[0])} y={12}>Limit window</text>}
          {hx != null && <g><line x1={X(hx)} x2={X(hx)} y1={m.t} y2={h - m.b} stroke="var(--mut)" strokeDasharray="3 3" />{tk.map(([s, q]) => <circle key={s.name} cx={X(q[0])} cy={Y(q[1])} r="4" fill={s.color} stroke="var(--card)" strokeWidth="2" />)}</g>}
        </svg>}
      {hx != null && !tbl && tk.length > 0 && <div className="tip" style={{ left: Math.min(X(hx) + 12, W - 206), top: 26 }}><b>{xf(tk[0][1][0])}{now != null && hx > now ? ', forecast' : ''}</b>{tk.map(([s, q]) => <div key={s.name}><i style={{ background: s.color }} />{s.name}<strong>{yf(q[1])} {unit}</strong></div>)}{bd && hx > now && <div>Range<strong>{yf(bd[1])} to {yf(bd[2])}</strong></div>}</div>}
    </div></div>;
}
export const Spark = ({ pts, w = 96, h = 26 }) => { if (!pts) return null; const v = pts.map(p => p[1]), a = Math.min(...v), b = Math.max(...v); return <svg width={w} height={h} className="spark" aria-hidden="true"><path d={pts.map((p, i) => (i ? 'L' : 'M') + (i / (pts.length - 1) * w).toFixed(1) + ' ' + (h - 3 - (p[1] - a) / (b - a || 1) * (h - 6)).toFixed(1)).join('')} fill="none" stroke="var(--s1)" strokeWidth="1.500" /></svg>; };
export const HBar = ({ l, v, max, mark, txt, tone, on }) => { const T = on ? 'button' : 'div'; return <T className="hb" type={on ? 'button' : undefined} onClick={on}><span>{l}</span><div><i className={tone} style={{ width: Math.max(0, v / max * 100) + '%' }} />{mark != null && <b style={{ left: mark / max * 100 + '%' }} />}</div><strong>{txt}</strong></T>; };

export function Sheet({ title, onClose, children, wide, side, foot }) {
  const r = useRef();
  useEffect(() => { const prev = document.activeElement; r.current?.focus(); return () => prev?.focus?.({ preventScroll: true }); }, []);
  const key = e => {
    if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
    if (e.key === 'Tab') { const f = [...r.current.querySelectorAll('button,input,select,textarea,a[href]')].filter(x => !x.disabled); if (!f.length) return; if (e.shiftKey && (document.activeElement === f[0] || document.activeElement === r.current)) { e.preventDefault(); f.at(-1).focus(); } else if (!e.shiftKey && document.activeElement === f.at(-1)) { e.preventDefault(); f[0].focus(); } }
  };
  return <div className={'veil ' + (side ? 'side' : '')} onMouseDown={e => e.target === e.currentTarget && onClose()}><div ref={r} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={'sheet' + (wide ? ' wide' : '')} onKeyDown={key}><div className="sh"><h2>{title}</h2><button type="button" className="ib" aria-label="Close" onClick={onClose}><Icon n="x" /></button></div><div className="sb">{children}</div>{foot && <div className="sf">{foot}</div>}</div></div>;
}
