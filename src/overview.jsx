import React, { useState, useRef, useLayoutEffect } from 'react';
import { useApp, status, can } from './store.js';
import { EQUIP, clock, stamp, uname, eqView, demandAt, demandHi, demandLo, capAt, measured, units, totalCap, pueNow, pueDay, PUE_EXP, STAGES, effects } from './model.js';
import { insights, grouped, span } from './insights.js';
import { Icon, Btn, Card, RecL, Prio, Kind, Stage } from './ui.jsx';

const f1 = v => v.toFixed(1), signed = v => (v < -0.04 ? '−' : v > 0.04 ? '+' : '') + Math.abs(v).toFixed(1);

/* The most important condition in one line, with one action */
function banner(s, st, L) {
  const p = s.plans.capacity, o = st.o, live = p && ['submitted', 'approved', 'done'].includes(p.stage);
  const cta = live ? { submitted: can(s, 'approve') ? 'Approve or decline plan' : 'View submitted plan', approved: 'Record plan carried out', done: 'Check plan response' }[p.stage] : 'Review response options';
  if (st.over) return { k: 'crit', i: 'crit', t: 'Cooling redundancy below N+1', d: 'All halls are still cooled, with no spare chiller.', cta, to: 'insights-capacity' };
  if (o.mid != null) return { k: 'high', i: 'warn', t: 'Cooling redundancy at risk', d: `Forecast constraint in ${span(o)}.`, cta, to: 'insights-capacity' };
  if (o.early != null) return { k: 'high', i: 'warn', t: 'Cooling redundancy margin is thin', d: `The top of the forecast range reaches the limit in about ${o.early} minutes.`, cta, to: 'insights-capacity' };
  if (live) return { k: 'ok', i: 'ok', t: 'Operating normally', d: 'Cooling redundancy is forecast to hold.', cta, to: 'insights-capacity' };
  const top = L.find(i => !i.done && i.sev === 'high');
  return { k: 'ok', i: 'ok', t: 'Operating normally', d: top ? `Cooling redundancy is forecast to hold. One item needs review: ${top.b.t}.` : 'Cooling redundancy is forecast to hold. No urgent items.', cta: top && 'Review it', to: top && 'insights-' + top.id };
}

function Kpis({ st }) {
  const { s, go } = useApp(), pue = pueNow(s), max = Math.max(st.cap, st.o.peak, st.dem) * 1.06, pc = v => v / max * 100 + '%', u = units(s, s.now), run = Object.values(u).filter(Boolean).length;
  const inv = s.recs.filter(r => r.stage < 7), no = inv.filter(r => !r.owner).length, short = Object.entries(u).filter(([k, v]) => v > 0 && v < 2.9 && k !== 'CH-05').map(x => x[0]);
  const D = Array.from({ length: 43 }, (_, i) => -14 + i / 3), fx = s.fix['CH-03'], pv = D.map(d => Math.abs(d) < 0.01 || fx != null && d * 1440 + s.now > fx ? pue : pueDay(d + s.now / 1440)), X = i => i / 42 * 120, Y = v => 38 - (v - 1.36) / 0.28 * 36;
  return <section className="kpis" aria-label="Key measures">
    <button type="button" onClick={() => go('thermal')} className="wide"><span className="kl">Cooling demand against N+1 capacity</span>
      <span className="kv"><strong>{f1(st.dem)}</strong> of {f1(st.cap)} MW <em>{st.head >= 0 ? f1(st.head) + ' MW headroom now' : f1(-st.head) + ' MW over the limit now'}</em></span>
      <span className="cbar" role="img" aria-label={`Demand ${f1(st.dem)} megawatts now, forecast peak ${f1(st.o.peak)}, N+1 limit ${f1(st.cap)}`}><i className="fc" style={{ width: pc(Math.max(st.o.peak, st.dem)) }} /><i className="nowb" style={{ width: pc(st.dem) }} /><b style={{ left: pc(st.cap) }} /></span>
      <span className="kn"><span><i className="sw nowb" />Now</span><span><i className="sw fc" />Forecast peak {f1(st.o.peak)}</span><span><i className="sw lim" />N+1 limit</span></span></button>
    <button type="button" onClick={() => go('thermal-forecast')}><span className="kl">Cooling redundancy</span><span className="kv"><strong>{st.over ? 'Below N+1' : 'N+1 held'}</strong></span>
      <span className="pips" role="img" aria-label={Object.entries(u).map(([k, v]) => `${k} ${v ? f1(v) + ' megawatts' : 'out of service'}`).join(', ')}>{Object.entries(u).map(([k, v]) => <span key={k}><i><b className={k !== 'CH-05' && v > 0 && v < 2.9 ? 'low' : ''} style={{ height: v / 2.9 * 100 + '%' }} /></i>{k.slice(3)}</span>)}</span>
      <span className="kn">{run} of 5 chillers{short.length ? `, ${short.join(', ')} reduced` : ''}</span></button>
    <button type="button" onClick={() => go('energy')}><span className="kl">PUE, Halls A to C</span><span className="kv"><strong>{pue.toFixed(2)}</strong> <em>expected {PUE_EXP.toFixed(2)}</em></span>
      <svg className="ksp" viewBox="0 0 120 40" preserveAspectRatio="none" role="img" aria-label="PUE over the last 14 days against 1.40 expected"><line x1="0" x2="120" y1={Y(1.4)} y2={Y(1.4)} stroke="var(--mut)" strokeDasharray="3 3" vectorEffect="non-scaling-stroke" /><path d={pv.map((v, i) => (i ? 'L' : 'M') + X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join('')} fill="none" stroke="var(--s1)" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
      <span className="kn">Last 14 days</span></button>
    <button type="button" onClick={() => go('service')}><span className="kl">Critical events</span><span className="kv"><strong className={st.over ? 'c-crit' : ''}>{st.over ? 1 : 0}</strong> active</span><span className="kx">{inv.length} open investigations</span><span className="kn">{no ? `${no} without an owner` : 'All have an owner'}</span></button>
  </section>;
}

/* Forecast: labelled in place, so it reads without a legend */
export function ForecastStory() {
  const { s } = useApp(), ref = useRef(), [[W, h], setBox] = useState([640, 300]), [hx, setHx] = useState(null), st = status(s), o = st.o, n = s.now, x0 = n - 120, x1 = n + 180;
  useLayoutEffect(() => { const f = () => ref.current && setBox([Math.max(240, ref.current.clientWidth), Math.max(280, ref.current.clientHeight)]), ro = new ResizeObserver(f); ro.observe(ref.current); f(); return () => ro.disconnect(); }, []);
  const T = (a, b) => Array.from({ length: Math.round((b - a) / 3) + 1 }, (_, i) => a + i * 3), F = T(n, x1), H = T(x0, n), d = t => demandAt(s, t), cp = t => capAt(s, t);
  const all = [...H.map(t => measured(s, t)), ...F.map(t => demandHi(s, t, n)), ...F.map(t => demandLo(s, t, n)), ...[...H, ...F].map(cp)], lo = Math.min(...all) - 0.35, hi = Math.max(...all) + 0.45;
  const m = { l: 36, r: 10, t: 8, b: 26 }, X = t => m.l + (t - x0) / (x1 - x0) * (W - m.l - m.r), Y = v => m.t + (hi - v) / (hi - lo) * (h - m.t - m.b), pt = (t, v) => X(t).toFixed(1) + ' ' + Y(v).toFixed(1), ln = (a, f) => 'M' + a.map(t => pt(t, f(t))).join('L');
  const step = [...H, ...F.slice(1)].map((t, i) => (i ? `H${X(t).toFixed(1)}V` : `M${X(t).toFixed(1)} `) + Y(cp(t)).toFixed(1)).join(''), ov = F.filter(t => d(t) > cp(t)), early = o.early, late = o.late ?? (early != null ? Math.min(early + 20, 180) : null), show = !st.over && early != null && early < 170;
  const pk = F.reduce((a, t) => d(t) > d(a) ? t : a, n), nar = W < 520, gap = nar ? 120 : 60, tick = Array.from({ length: 7 }, (_, i) => Math.ceil((x0 + 20) / gap) * gap - 20 + i * gap).filter(t => t < x1 - 8), yt = []; for (let v = Math.ceil(lo * 2) / 2; v <= hi; v += 0.5) if (hi - lo < 3 || v % 1 === 0) yt.push(v);
  const mv = e => { const r = e.currentTarget.getBoundingClientRect(), t = x0 + (e.clientX - r.left - m.l) / (W - m.l - m.r) * (x1 - x0); setHx(Math.max(x0, Math.min(x1, Math.round(t / 3) * 3))); }, hv = hx == null ? null : hx <= n ? measured(s, hx) : d(hx), limY = Y(cp(x0)), nowY = Y(st.dem), near = Math.abs(nowY + 15 - Y(st.cap)) < 18, moved = Math.abs(cp(x0) - st.cap) > 0.01;
  let pkY = Y(demandHi(s, Math.min(pk + 40, x1), n)) - 8; if (pkY < m.t + 12 || Math.abs(pkY - 5 - Y(cp(x1))) < 16) pkY = Y(demandLo(s, x1, n)) + 18;
  return <div className="story" ref={ref}>
    <svg width={W} height={h} role="img" aria-label={`Cooling demand is ${f1(st.dem)} megawatts, forecast to peak at ${f1(d(pk))}. The N+1 limit is ${f1(st.cap)}. ${show ? `The limit is expected in ${span(o)}.` : ''}`} onPointerMove={mv} onPointerDown={mv} onPointerLeave={() => setHx(null)}>
      {yt.map(v => <g key={v}><line x1={m.l} x2={W - m.r} y1={Y(v)} y2={Y(v)} stroke="var(--grid)" /><text x={m.l - 7} y={Y(v) + 4} textAnchor="end">{f1(v)}</text></g>)}
      {tick.map(t => <text key={t} x={X(t)} y={h - 6} textAnchor="middle">{clock(t)}</text>)}
      {show && <rect x={X(n + early)} y={m.t} width={Math.max(4, X(n + Math.min(late, 180)) - X(n + early))} height={h - m.t - m.b} fill="var(--high-bg)" />}
      <path d={'M' + F.map(t => pt(t, demandHi(s, t, n))).join('L') + 'L' + [...F].reverse().map(t => pt(t, demandLo(s, t, n))).join('L') + 'Z'} fill="var(--s1)" opacity=".17" />
      {ov.length > 1 && <path d={ln(ov, d) + 'L' + [...ov].reverse().map(t => pt(t, cp(t))).join('L') + 'Z'} fill="var(--s2)" opacity=".32" />}
      <path d={step} fill="none" stroke="var(--ink)" strokeWidth="2" />
      <path d={ln(H, t => measured(s, t))} fill="none" stroke="var(--s1)" strokeWidth="2.5" strokeLinejoin="round" /><path d={ln(F, d)} fill="none" stroke="var(--s1)" strokeWidth="2.5" strokeDasharray="6 5" />
      <line x1={X(n)} x2={X(n)} y1={m.t} y2={h - m.b} stroke="var(--mut)" /><circle cx={X(n)} cy={Y(st.dem)} r="5" fill="var(--s1)" stroke="var(--card)" strokeWidth="2" />
      <text className="tl" x={m.l + 6} y={limY - 8}>N+1 limit {f1(cp(x0))} MW</text>
      {moved && <text className="tl" x={X(n) + 9} y={Y(st.cap) - 8}>Now {f1(st.cap)} MW</text>}
      <text className="tl b" x={near ? X(n) - 10 : X(n) + 9} y={near ? nowY - 14 : nowY + 20} textAnchor={near ? 'end' : 'start'}>{f1(st.dem)} MW now</text>
      <text className="tl b" x={W - m.r - 4} y={pkY} textAnchor="end">{f1(d(pk))} MW forecast peak</text>
      {show && <text className="tl hot" x={Math.min(X(n + (early + Math.min(late, 180)) / 2), W - 70)} y={h - m.b - 9} textAnchor="middle">{span(o, 'min')}</text>}
      {hx != null && <g><line x1={X(hx)} x2={X(hx)} y1={m.t} y2={h - m.b} stroke="var(--mut)" strokeDasharray="3 3" /><circle cx={X(hx)} cy={Y(hv)} r="4" fill="var(--s1)" stroke="var(--card)" strokeWidth="2" /></g>}
    </svg>
    {hx != null && <div className="tip" style={{ left: Math.min(X(hx) + 12, W - 206), top: 10 }}><b>{clock(hx)}, {hx <= n ? 'measured' : 'forecast'}</b><div>Demand<strong>{f1(hv)} MW</strong></div>{hx > n && <div>Range<strong>{demandLo(s, hx, n).toFixed(1)} to {demandHi(s, hx, n).toFixed(1)}</strong></div>}<div>N+1 limit<strong>{f1(cp(hx))} MW</strong></div></div>}
  </div>;
}
function Forecast({ st }) {
  const { s, go } = useApp(), o = st.o; let back = null; if (st.over) for (let t = s.now; t < s.now + 720; t++) if (demandAt(s, t) <= capAt(s, t)) { back = Math.ceil((t + 20) / 5) * 5 - 20; break; }
  const F = st.over ? [['Now', 'below the N+1 limit', 'crit'], [back != null ? 'About ' + clock(back) : 'Unknown', 'forecast return to N+1']] : o.early != null ? [[span(o, 'min'), 'until the N+1 limit, if nothing changes', 'high'], o.minGap < 0 ? [`${f1(-o.minGap)} MW`, `over the limit at the ${clock(o.at)} peak`] : [`${f1(o.minGap)} MW`, 'margin on the central forecast']] : [[`${f1(o.minGap)} MW`, 'smallest margin in the next 6 hours'], [clock(o.at), 'forecast peak']];
  return <Card t="Cooling capacity forecast" c="fcard" a={<button type="button" className="lnk" onClick={() => go('thermal-forecast')}>Full forecast</button>}>
    <div className="facts">{F.map(([v, l, c]) => <div key={l}><strong className={c ? 'c-' + c : ''}>{v}</strong><span>{l}</span></div>)}</div>
    <ForecastStory />
    <p className="redn"><b>N+1 is about spare capacity.</b> Above the limit, halls stay cooled up to {f1(totalCap(s, s.now))} MW, but one chiller failure could cause a shortfall.</p></Card>;
}

function Row({ i, sub, fx, over }) {
  const { s, go } = useApp(), p = i.id === 'capacity' && s.plans.capacity, own = p && p.stage !== 'verified' ? 'Plan ' + ({ submitted: 'awaiting approval', approved: 'approved', done: 'carried out', declined: 'declined' })[p.stage] : i.rec ? i.rec.stage === 0 && !i.rec.owner ? 'Reported, no owner' : `${STAGES[i.rec.stage]}${i.rec.owner ? ', ' + uname(i.rec.owner).split(' ')[0] : ''}` : 'Not yet investigated';
  return <a className={sub ? 'nr sub' : 'nr'} href={'#insights-' + i.id} onClick={e => { e.preventDefault(); go('insights-' + i.id); }}>
    <span className="nt">{i.b.t}</span>{sub ? <span className={'nd' + (fx?.alone < 0 ? ' c-high' : '')}>{fx ? signed(fx.alone) + ' MW' : '–'}</span> : <><span className="nm"><Prio s={i.sev} />{i.b.w && <span>{i.b.w}</span>}<span>{own}</span></span><span className="ni">{i.b.imp}</span></>}{sub && <span className="nm"><span>{own}</span><span>{i.b.late && !over ? 'Too late alone: ' + i.b.how.charAt(0).toLowerCase() + i.b.how.slice(1) : i.b.how}</span></span>}<Icon n="next" s={16} /></a>;
}
function Attention({ L, st }) {
  const { s, go } = useApp(), fx = effects(s), G = grouped(L), [open, setOpen] = useState(false), [all, setAll] = useState(false), urgent = G.filter(g => ['crit', 'high'].includes(g.i.sev)).length, cap = Math.max(3, urgent), V = all ? G : G.slice(0, cap);
  return <Card t="Needs attention" c="need" a={<button type="button" className="lnk" onClick={() => go('insights')}>All insights</button>}>
    {!G.length && <p className="empty">Nothing needs attention right now.</p>}
    <ul>{V.map(({ i, kids }) => <li key={i.id} className={kids.length ? 'grp' : ''}><Row i={i} />{kids.length > 0 && <div className="kids"><button type="button" className="exp" aria-expanded={open} onClick={() => setOpen(!open)}><Icon n={open ? 'down' : 'next'} s={14} />{kids.length} contributing {kids.length > 1 ? 'factors' : 'factor'}</button>{open && <><p className="khead"><span>If only this were fixed</span><span>Margin at {clock(fx.T)}</span></p>{kids.map(k => <Row key={k.id} i={k} sub over={st.over} fx={fx.L.find(x => x.id === k.id)} />)}</>}</div>}</li>)}</ul>
    {G.length > cap && <button type="button" className="lnk more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show ${G.length - cap} more`}</button>}</Card>;
}

const short = f => { const t = f.b || f.text.split(/: |\. /)[0], e = f.eq[0]; return e && !f.eq.some(x => t.includes(x)) ? `${e}: ${t.charAt(0).toLowerCase() + t.slice(1)}` : t; };
const basis = f => f.k === 'measured' ? 'Measured' : /verified|complete|carried out|check:|approved/i.test(f.b || f.text) ? 'Confirmed' : 'Reported';
function Changes() {
  const { s, go, openRec } = useApp(), [all, setAll] = useState(false), rec39 = s.tasks.some(t => t.eq === 'CHWP-02' && t.done) || s.obs.some(o => o.eq === 'CHWP-02') || s.recs.some(r => r.eq.includes('CHWP-02'));
  const L = [{ t: -75, x: 'Hall D load passed customer schedule', k: 'Measured', to: 'insights-halld' }, { t: -140, x: 'CH-05 return moved from 12:00 to 17:00', k: 'Reported', rec: 'INV-1040' }, { t: -300, x: 'CH-03 capacity down to 2.3 MW', k: 'Estimated', to: 'insights-ch03' }, { t: -400, x: 'CH-05 out of service for maintenance', k: 'Confirmed', rec: 'INV-1040' },
    ...s.feed.filter(f => f.t >= 0 && !/^Owner set|^Handoff note/.test(f.text)).map(f => ({ t: f.t, x: short(f), k: basis(f), rec: f.rec, to: f.eq[0] ? 'equipment-' + f.eq[0].toLowerCase() : 'insights-capacity' }))].map((e, n) => ({ ...e, n })).sort((a, b) => b.t - a.t || b.n - a.n);
  const go2 = e => e.rec ? openRec(e.rec) : go(e.to), V = all ? L : L.slice(0, 5);
  return <Card t="Since the last shift" c="chg" a={<button type="button" className="lnk" onClick={() => go('rounds-handoff')}>Shift handoff</button>}>
    {!rec39 && <button type="button" className="ho" onClick={() => go('insights-pump')}><Icon n="clip" s={18} /><span><b>Open from handoff</b>CHWP-02 sounded rough overnight, not yet checked</span><Icon n="next" s={16} /></button>}
    <ul className="feed">{V.map((e, i) => <li key={i}><button type="button" onClick={() => go2(e)}><time>{stamp(e.t, s.now)}</time><span>{e.x}</span><Kind k={e.k} /></button></li>)}</ul>
    {L.length > 5 && <button type="button" className="lnk more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show ${L.length - 5} more`}</button>}</Card>;
}

export function Overview() {
  const { s, go } = useApp(), st = status(s), L = insights(s), b = banner(s, st, L), hv = EQUIP.map(e => eqView(e.id, s).health), cnt = k => hv.filter(x => x === k).length, svc = s.recs.filter(r => r.stage >= 3 && r.stage < 7);
  const H = [['Healthy', 'ok'], ['Watch', 'med'], ['Degraded', 'high'], ['In maintenance', 'low']];
  return <div className="ov">
    <section className={'brief ' + b.k}><Icon n={b.i} s={26} /><div><h1>{b.t}</h1><p>{b.d}</p></div>{b.cta && <Btn p={b.k !== 'ok'} onClick={() => go(b.to)}>{b.cta}</Btn>}</section>
    <Kpis st={st} />
    <div className="prime"><div className="lane"><Forecast st={st} /><Changes /></div><div className="lane"><Attention L={L} st={st} />
      <Card t="Service activity" c="quiet svcc" a={<button type="button" className="lnk" onClick={() => go('service')}>All service</button>}><ul className="feed svc">{svc.map(r => <li key={r.id}><span><RecL id={r.id} /> {r.title}</span><small>{STAGES[r.stage]}{r.stage === 4 ? ', ' + stamp(r.eta, s.now) : ''}</small></li>)}{!svc.length && <li><small>No service under way.</small></li>}</ul></Card></div></div>
    <Card t="Equipment health" c="quiet health" a={<button type="button" className="lnk" onClick={() => go('equipment')}>Inventory</button>}><div className="hstack" aria-hidden="true">{H.map(([k, c]) => <i key={k} className={c} style={{ flex: cnt(k) }} />)}</div><dl className="hl">{H.map(([k, c]) => <React.Fragment key={k}><dt><i className={'sw ' + c} />{k}</dt><dd>{cnt(k)}</dd></React.Fragment>)}</dl></Card>
  </div>;
}
