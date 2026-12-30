import React, { useState, useRef, useLayoutEffect } from 'react';
import { useApp, status, can, mode, life, LIFE, closure, toVerify, riskOpen, riskClosing, log } from './store.js';
import { OPTIONS, optionState, leadText, hallState, dur, wo, held } from './ops.js';
import { Closure, planName, usePlan } from './risk.jsx';
import { EQUIP, clock, stamp, uname, eqView, demandAt, demandHi, demandLo, capAt, measured, units, totalCap, pueNow, pueDay, PUE_EXP, STAGES, effects, USERS, EQ, TYPES, point, healed } from './model.js';
import { insights, grouped, span } from './insights.js';
import { Icon, Ai, Ask, Btn, Card, Tag, EqL, RecL, Prio, Kind, Stage } from './ui.jsx';

const f1 = v => v.toFixed(1), signed = v => (v < -0.04 ? '−' : v > 0.04 ? '+' : '') + Math.abs(v).toFixed(1);

/* What is true now, what is forecast, and one next action for this person */
function Banner({ m, st, L }) {
  const { s, go, modal } = useApp(), role = USERS[s.user].role, p = s.plans.capacity, o = st.o, C = closure(s), left = C.filter(x => !x.ok).length, rep = toVerify(s).filter(r => r.pr !== 'Low'), mine = s.tasks.filter(t => !t.done && t.who === s.user && t.route === 'Verification requests')[0];
  const now = { normal: 'Within operating limits', emerging: 'Within operating limits', incident: `Below N+1 since ${clock(s.breach ?? s.now)}`, recovery: 'Margin restored' }[m], top = L.find(i => !i.done && i.sev === 'high');
  const B = { emerging: ['high', 'warn', o.mid != null ? 'Cooling redundancy at risk' : 'Cooling redundancy margin is thin', o.mid != null ? `Forecast constraint in ${span(o)}.` : `The top of the forecast range reaches the limit in about ${o.early} minutes.`],
    incident: ['crit', 'crit', 'Cooling redundancy below N+1', 'All halls are still cooled, with no spare chiller.'],
    recovery: riskClosing(s) ? ['rec', 'clock', 'Recovering, not yet verified', `${left} of ${C.length} checks left before the cooling risk can close.`] : ['rec', 'clock', 'Repair awaiting verification', rep.map(r => r.eq[0]).join(', ') + ' is back in use. Its performance is not yet confirmed.'],
    normal: ['ok', 'ok', 'Operating normally', 'No cooling constraint is forecast in the next 6 hours.'] }[m];
  let act = null; const risk = 'insights-capacity';
  if (role === 'technician') act = mine ? ['Open next request', () => go('rounds-' + mine.id.toLowerCase())] : null;
  else if (p?.stage === 'submitted' && can(s, 'approve')) act = ['Review plan', () => modal('approve', {})];
  else if (m === 'emerging' || m === 'incident') act = [p ? { submitted: 'View submitted plan', approved: 'Track approved actions', done: 'Check the outcome', measured: 'Plan a further response' }[p.stage] || 'Compare responses' : role === 'manager' ? 'See response status' : 'Compare responses', () => go(risk)];
  else if (m === 'recovery') act = riskClosing(s) ? [p?.stage === 'done' ? 'Check the outcome' : 'Review closure checks', () => go(risk)] : ['Verify repair', () => go('service-' + rep[0].id.toLowerCase())];
  else if (top && role === 'engineer') act = ['Review ' + top.eq[0], () => go('insights-' + top.id)];
  return <section className={'brief ' + B[0]} data-mode={m}><div className="bnow"><span>Now</span><b><i className={'dotk ' + (m === 'incident' ? 'crit' : 'ok')} />{now}</b></div><div className="bmain"><Icon n={B[1]} s={26} /><div><h1>{B[2]}</h1><p>{B[3]}</p></div></div>{act && <Btn p={m !== 'normal'} onClick={act[1]}>{act[0]}</Btn>}</section>;
}

function Kpis({ st, mgr }) {
  const { s, go } = useApp(), pue = pueNow(s), max = Math.max(st.cap, st.o.peak, st.dem) * 1.06, pc = v => v / max * 100 + '%', u = units(s, s.now), run = Object.values(u).filter(Boolean).length;
  const hs = hallState(s), close = [...hs].sort((a, b) => (a.lim - a.max) - (b.lim - b.max))[0], inv = s.recs.filter(r => r.stage < 7), no = inv.filter(r => !r.owner).length, short = Object.entries(u).filter(([k, v]) => v > 0 && v < 2.9 && k !== 'CH-05').map(x => x[0]);
  const D = Array.from({ length: 43 }, (_, i) => -14 + i / 3), fx = s.fix['CH-03'], pv = D.map(d => Math.abs(d) < 0.01 || fx != null && d * 1440 + s.now > fx ? pue : pueDay(d + s.now / 1440)), X = i => i / 42 * 120, Y = v => 38 - (v - 1.36) / 0.28 * 36;
  return <section className="kpis" aria-label="Key measures">
    <button type="button" onClick={() => go('thermal')} className="wide"><span className="kl">Cooling demand against N+1 capacity</span>
      <span className="kv"><strong>{f1(st.dem)}</strong> of {f1(st.cap)} MW thermal <em>{st.head >= 0 ? f1(st.head) + ' MW headroom now' : f1(-st.head) + ' MW over the limit now'}</em></span>
      <span className="cbar" role="img" aria-label={`Demand ${f1(st.dem)} megawatts now, forecast peak ${f1(st.o.peak)}, N+1 limit ${f1(st.cap)}`}><i className="fc" style={{ width: pc(Math.max(st.o.peak, st.dem)) }} /><i className="nowb" style={{ width: pc(st.dem) }} /><b style={{ left: pc(st.cap) }} /></span>
      <span className="kn"><span><i className="sw nowb" />Now</span><span><i className="sw fc" />Forecast peak {f1(st.o.peak)}</span><span><i className="sw lim" />N+1 limit</span></span></button>
    {mgr && <button type="button" onClick={() => go('thermal-halls')}><span className="kl">Thermal SLA</span><span className="kv"><strong>{hs.filter(h => h.ok).length} of 4</strong> halls in range</span><span className="kx">No breach this quarter</span><span className="kn">Closest: {close.name}, {(close.lim - close.max).toFixed(1)} °F to spare</span></button>}
    {!mgr && <button type="button" onClick={() => go('thermal-forecast')}><span className="kl">Cooling redundancy</span><span className="kv"><strong>{st.over ? 'Below N+1' : 'N+1 held'}</strong></span>
      <span className="pips" role="img" aria-label={Object.entries(u).map(([k, v]) => `${k} ${v ? f1(v) + ' megawatts' : 'out of service'}`).join(', ')}>{Object.entries(u).map(([k, v]) => <span key={k}><i><b className={k !== 'CH-05' && v > 0 && v < 2.9 ? 'low' : ''} style={{ height: v / 2.9 * 100 + '%' }} /></i>{k.slice(3)}</span>)}</span>
      <span className="kn">{run} of 5 chillers{short.length ? `, ${short.join(', ')} reduced` : ''}</span></button>}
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
  const m = { l: 36, r: 10, t: 14, b: 26 }, X = t => m.l + (t - x0) / (x1 - x0) * (W - m.l - m.r), Y = v => m.t + (hi - v) / (hi - lo) * (h - m.t - m.b), pt = (t, v) => X(t).toFixed(1) + ' ' + Y(v).toFixed(1), ln = (a, f) => 'M' + a.map(t => pt(t, f(t))).join('L');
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
      <text x={m.l + 2} y={m.t + 4}>MW thermal</text>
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
  return <Card ai t="Cooling capacity forecast" c="fcard" a={<span className="acts"><Ask q="Explain this forecast">Explain</Ask><button type="button" className="lnk" onClick={() => go('thermal-forecast')}>Full forecast</button></span>}>
    <div className="facts">{F.map(([v, l, c]) => <div key={l}><strong className={c ? 'c-' + c : ''}>{v}</strong><span>{l}</span></div>)}</div>
    <ForecastStory />
    <p className="redn"><b>N+1 is about spare capacity.</b> Above the limit, halls stay cooled up to {f1(totalCap(s, s.now))} MW, but one chiller failure could cause a shortfall.</p></Card>;
}

function Row({ i, sub, fx, over }) {
  const { s, go } = useApp(), own = i.id === 'capacity' ? `${LIFE[life(s)]}, ${s.risk.owner ? uname(s.risk.owner).split(' ')[0] : 'no owner'}` : i.rec ? i.rec.stage === 0 && !i.rec.owner ? 'Reported, no owner' : `${STAGES[i.rec.stage]}${i.rec.owner ? ', ' + uname(i.rec.owner).split(' ')[0] : ''}` : 'Not yet investigated';
  return <a className={sub ? 'nr sub' : 'nr'} href={'#insights-' + i.id} onClick={e => { e.preventDefault(); go('insights-' + i.id); }}>
    <span className="nt">{i.b.t}</span>{sub ? <span className="nd">{fx ? '−' + f1(fx.v) + ' MW' : '–'}</span> : <><span className="nm"><Prio s={i.sev} />{i.b.w && !(i.id === 'capacity') && <span>{i.b.w}</span>}<span>{own}</span></span><span className="ni">{i.b.imp}</span></>}{sub && <span className="nm"><span>{own}</span><span>{over || !i.b.late ? i.b.how : 'No action in time'}</span></span>}<Icon n="next" s={16} /></a>;
}
function Attention({ L, st, title = 'Needs attention' }) {
  const { s, go } = useApp(), fx = effects(s), G = grouped(L), [open, setOpen] = useState(false), [all, setAll] = useState(false), urgent = G.filter(g => ['crit', 'high'].includes(g.i.sev)).length, cap = Math.max(3, urgent), V = all ? G : G.slice(0, cap);
  return <Card t={title} c="need" a={<button type="button" className="lnk" onClick={() => go('insights')}>All insights</button>}>
    {!G.length && <p className="empty">Nothing needs attention right now.</p>}
    <ul>{V.map(({ i, kids }) => <li key={i.id} className={kids.length ? 'grp' : ''}><Row i={i} />{kids.length > 0 && <div className="kids"><button type="button" className="exp" aria-expanded={open} onClick={() => setOpen(!open)}><Icon n={open ? 'down' : 'next'} s={14} />{kids.length} contributing {kids.length > 1 ? 'factors' : 'factor'}</button>{open && <><p className="khead"><span>Effect on margin</span><span>At the {clock(fx.T)} peak</span></p>{kids.map(k => <Row key={k.id} i={k} sub over={st.over} fx={fx.L.find(x => x.id === k.id)} />)}</>}</div>}</li>)}</ul>
    {G.length > cap && <button type="button" className="lnk more" onClick={() => setAll(!all)}>{all ? 'Show fewer' : `Show ${G.length - cap} more`}</button>}</Card>;
}

const short = f => { if (f.b) return f.b; const t = f.text.split(/: |\. /)[0], e = f.eq[0]; return e && !f.eq.some(x => t.includes(x)) ? `${e}: ${t.charAt(0).toLowerCase() + t.slice(1)}` : t; };
const basis = f => f.k === 'measured' || /outcome measured/.test(f.b || '') ? 'Measured' : /verified|complete|carried out|check:|approved/i.test(f.b || f.text) ? 'Confirmed' : 'Reported';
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

/* ---------- Cards that only appear when the situation calls for them ---------- */
function ResponseCard() {
  const { s, go } = useApp(), p = s.plans.capacity, n = life(s), O = OPTIONS.map(o => ({ o, st: optionState(s, o) })).filter(x => x.st.k === 'open' && x.o.ops), late = OPTIONS.length - O.length;
  const done = p?.acts && Object.values(p.acts).filter(Boolean).length;
  return <Card ai={n === 0} t="Response" c="resp" a={<button type="button" className="lnk" onClick={() => go('insights-capacity')}>{n ? 'Open plan' : 'Compare all'}</button>}>
    <div className="mini" aria-label={'Stage: ' + LIFE[n]}>{LIFE.map((x, i) => <i key={x} className={i <= n ? 'on' : ''} />)}<span>{LIFE[n]}</span></div>
    {n === 0 || !p || p.stage === 'declined' ? <><ul className="feed svc">{O.map(({ o, st }) => <li key={o.id}><strong>{o.name}</strong><small>{leadText(s, o)}. {held(st.e.o) === 'no' ? 'Not enough alone: ' : held(st.e.o) === 'thin' ? 'Holds N+1, thinly: ' : 'Holds N+1: '}{signed(st.e.o.minGap)} MW smallest margin</small></li>)}{!O.length && <li><small>No option can act before the limit.</small></li>}</ul>{late > 0 && <p className="mut">{late} other options arrive too late or are unsafe now.</p>}</>
      : <p>{planName(p.sel)}. <span className="mut">{p.stage === 'submitted' ? 'Waiting for Marcus Webb. No action taken yet.' : p.stage === 'approved' ? `Approved. ${done} of ${Object.keys(p.acts).length} actions carried out.` : p.stage === 'done' ? 'Carried out. Outcome not yet measured.' : p.result}</span></p>}</Card>;
}
function Impact({ st }) {
  const { s, go } = useApp(), hs = hallState(s), P = usePlan(), o = st.o, since = s.breach ?? s.now, short = totalCap(s, s.now) - 2.9 - st.dem;
  return <Card t="Impact now" c="impact" a={<button type="button" className="lnk" onClick={() => go('thermal')}>System map</button>}><div className="facts"><div><strong className="c-crit">{f1(Math.max(0.1, st.dem - st.cap))} MW</strong><span>over the N+1 limit</span></div><div><strong>{dur(Math.max(1, s.now - since))}</strong><span>so far</span></div></div>
    <ul className="halls">{hs.map(h => <li key={h.id}><b>{h.name}</b><span>{h.max.toFixed(0)} of {h.lim.toFixed(0)} °F</span><small>{h.ok ? 'In range' : 'Out of range'}</small></li>)}</ul>
    <p>If a large chiller failed now, cooling would be {f1(Math.abs(short))} MW {short < 0 ? 'short' : 'to spare'}.</p><p className="mut">Affected: <EqL id="CH-03" />, <EqL id="CH-05" /> and the Hall D CDUs</p>
    <div className="vs"><span><b>Owner:</b> {uname(s.risk.owner)}</span>{!s.risk.owner && can(s, 'plan') && <Btn sm onClick={P.own}>Take ownership</Btn>}</div></Card>;
}
function Limits({ st }) {
  const { s, go } = useApp(), hs = hallState(s), w = hs.filter(h => h.id !== 'D').sort((a, b) => b.max - a.max)[0], D = hs[3], cw = point('CT-01', 'lwt', s), sup = point('CH-01', 'chws', s);
  const R = [['Cooling demand', st.dem, st.cap, 'MW', 1, 'thermal-forecast', 'N+1 limit'], ['Warmest rack inlet, ' + w.name, w.max, 80.6, '°F', 1, 'thermal-halls', 'limit', 60], ['Hall D return coolant', D.max, 118, '°F', 1, 'thermal-halls', 'limit', 80], ['Supply water, CH-01', sup.v, 46, '°F', 1, 'equipment-ch-01', 'limit', 38], ['Tower water, CT-01', cw.v, 85, '°F', 1, 'equipment-ct-01', 'limit', 60]];
  return <Card t="Within configured limits" sub="Current readings against each limit"><div>{R.map(([l, v, x, u, d, to, n, z = 0]) => <button type="button" className="hb" key={l} onClick={() => go(to)}><span>{l}</span><div><i style={{ width: Math.min(100, (v - z) / (x - z) * 100) + '%' }} /></div><strong>{v.toFixed(d)} of {x} {u}</strong></button>)}</div></Card>;
}
function Improve() {
  const { s, go } = useApp(), L = [!healed(s, 'CH-03') && ['Clean CH-03 condenser tubes overnight', 'About 410 kW and 0.6 MW of cooling capacity', 'insights-ch03'], s.recs.find(r => r.id === 'INV-1039').stage < 5 && ['Restore UPS-B1 and B2 to eco mode', 'About 90 kW, once battery health is confirmed', 'insights-pue'], ['Connect CT-04 to the BMS', 'Removes the largest gap in the cooling forecast', 'data'], ['Add submeters in Halls A to C', 'Would explain about 200 kW of energy use', 'energy']].filter(Boolean);
  return <Card ai t="Opportunities to improve"><ul className="feed svc">{L.map(x => <li key={x[0]}><button type="button" className="lnk" onClick={() => go(x[2])}>{x[0]}</button><small>{x[1]}</small></li>)}</ul></Card>;
}
function Upcoming() {
  const { s, go } = useApp(), sch = s.recs.filter(r => r.stage === 4);
  return <Card t="Upcoming maintenance" a={<button type="button" className="lnk" onClick={() => go('service')}>All service</button>}><ul className="feed svc">{sch.map(r => <li key={r.id}><span><RecL id={r.id} /> {r.title}</span><small>{stamp(r.eta, s.now)}, {wo(r).id}</small></li>)}<li><button type="button" className="lnk" onClick={() => go('insights-ct02')}>CT-02 gearbox oil change</button><small>Due about Aug 27</small></li></ul></Card>;
}
function Verifying() {
  const { s, openRec, go } = useApp(), R = toVerify(s), T = s.tasks.filter(t => !t.done && t.route === 'Verification requests');
  return <Card t="Still to verify" sub="Work is done. Performance is not yet confirmed.">{R.length + T.length ? <ul className="feed svc">{R.map(r => <li key={r.id}><span><RecL id={r.id} /> {r.title}</span><small>Work complete, owner {uname(r.owner)}</small></li>)}{T.map(t => <li key={t.id}><button type="button" className="lnk" onClick={() => go('rounds-' + t.id.toLowerCase())}>{t.eq}: {t.title}</button><small>With {uname(t.who)}</small></li>)}</ul> : <p className="empty">No repairs are waiting.</p>}</Card>;
}
function ServiceCard({ mgr }) {
  const { s, go } = useApp(), svc = s.recs.filter(r => r.stage >= 3 && r.stage < 7);
  return <Card t={mgr ? 'Service coordination' : 'Service activity'} c="quiet svcc" a={<button type="button" className="lnk" onClick={() => go('service')}>All service</button>}><ul className="feed svc">{svc.map(r => <li key={r.id}><span><RecL id={r.id} /> {r.title}</span><small>{STAGES[r.stage]}{r.stage === 4 ? ', ' + stamp(r.eta, s.now) : ''}{mgr && r.provider ? '. ' + r.provider.replace(/ \(.*/, '') : ''}. {wo(r)?.id}</small></li>)}{!svc.length && <li><small>No service under way.</small></li>}</ul></Card>;
}
function HealthCard() {
  const { s, go } = useApp(), hv = EQUIP.map(e => eqView(e.id, s).health), cnt = k => hv.filter(x => x === k).length, H = [['Healthy', 'ok'], ['Watch', 'med'], ['Degraded', 'high'], ['In maintenance', 'low']], part = EQUIP.filter(e => e.conn !== 'Connected').length;
  return <Card t="Equipment health" c="quiet health" a={<button type="button" className="lnk" onClick={() => go('equipment-data-partial')}>{part} units with limited data</button>}><div className="hstack" aria-hidden="true">{H.map(([k, c]) => <i key={k} className={c} style={{ flex: cnt(k) }} />)}</div><div className="hlinks">{H.map(([k, c]) => <button type="button" key={k} onClick={() => go('equipment-health-' + k.toLowerCase().replace(' ', '-'))}><i className={'sw ' + c} />{k} <b>{cnt(k)}</b></button>)}</div></Card>;
}

/* ---------- Manager ---------- */
function Approvals() {
  const { s, act, modal, toast } = useApp(), p = s.plans.capacity, D = s.drafts.filter(d => d.st === 'review'), n = (p?.stage === 'submitted') + D.length;
  return <Card t="Waiting for your decision" c={n ? 'pri appr' : 'appr'}>{!n && <p className="empty">Nothing needs your approval.</p>}<ul className="acts2">{p?.stage === 'submitted' && <li><div><strong>Cooling response plan</strong><small>{planName(p.sel)}. Proposed by {uname(p.by)} at {clock(p.t)}.</small></div><Btn p sm onClick={() => modal('approve', {})}>Review and decide</Btn></li>}{D.map(d => <li key={d.id}><div><strong>{d.kind}</strong><small>Drafted by {uname(d.by)} with Willis at {clock(d.t)}</small></div><Btn sm onClick={() => modal('draft', { id: d.id })}>Review draft</Btn></li>)}</ul></Card>;
}
function Sla({ st, m }) {
  const { s, go } = useApp(), o = st.o, pue = pueNow(s);
  return <Card t="Uptime and SLA exposure"><dl className="big2"><dt>Thermal SLA</dt><dd>Met in all halls</dd><dt>N+1 commitment</dt><dd className={st.over ? 'c-crit' : o.lost ? 'c-high' : ''}>{st.over ? 'Not met now' : o.lost ? `At risk for up to ${dur(o.lost)}` : 'Met, and forecast to hold'}</dd><dt>Customer notice</dt><dd>{s.drafts.some(d => /advisory/i.test(d.kind)) ? s.drafts.find(d => /advisory/i.test(d.kind)).st === 'ok' ? 'Advisory approved' : 'Advisory awaiting review' : m === 'incident' || o.lost ? 'None drafted' : 'Not needed'}</dd><dt>Extra energy</dt><dd><button type="button" className="lnk" onClick={() => go('energy')}>{Math.round((pue - 1.4) * 400) * 10} kW above expected</button></dd></dl>{(m === 'incident' || m === 'emerging') && <Ask q="Draft a customer advisory for review">Draft a customer advisory</Ask>}</Card>;
}
function Owners() {
  const { s, openRec } = useApp(), R = s.recs.filter(r => r.stage < 7).sort((a, b) => !!a.owner - !!b.owner || (b.pr === 'High') - (a.pr === 'High'));
  return <Card t="Escalations and ownership"><ul className="feed svc">{riskOpen(s) && <li><span><b>Cooling risk</b></span><small>{LIFE[life(s)]}. {s.risk.owner ? 'Owner ' + uname(s.risk.owner) : 'No owner yet'}</small></li>}{R.map(r => <li key={r.id}><span><RecL id={r.id} /> {r.title}</span><small>{r.owner ? uname(r.owner) : <b className="c-high">No owner</b>}. {STAGES[r.stage]}{r.pr === 'High' ? '. High priority' : ''}</small></li>)}</ul></Card>;
}
function Outcomes() {
  const { s, go } = useApp(), R = s.recs.filter(r => r.stage === 7).slice(0, 3);
  return <Card t="Verified outcomes" a={<button type="button" className="lnk" onClick={() => go('reports')}>Reports</button>}><ul className="feed svc">{s.risk.res && <li><span><b>Cooling risk resolved</b></span><small>{s.risk.res.note}</small></li>}{R.map(r => <li key={r.id}><span><RecL id={r.id} /> {r.title}</span><small>{r.verified}</small></li>)}</ul></Card>;
}

/* ---------- Technician ---------- */
function Shift({ st, m }) {
  const { s, go, modal } = useApp(), M = s.tasks.filter(t => t.who === s.user), op = M.filter(t => !t.done), req = op.filter(t => t.route === 'Verification requests'), rt = op.filter(t => t.route !== 'Verification requests'), G = [...new Set(M.filter(t => t.route !== 'Verification requests').map(t => t.route))], nx = req[0] || rt[0], O = s.obs.filter(o => o.by === s.user && !o.closed), W = s.recs.filter(r => [4, 5].includes(r.stage));
  const Li = ({ t }) => <li><button type="button" onClick={() => go('rounds-' + t.id.toLowerCase())}><span><strong>{t.eq}</strong> {t.title}<small>{EQ[t.eq].loc}</small></span><Icon n="next" /></button></li>;
  return <><Btn p i="plus" className="btn p wideb" onClick={() => modal('report', {})}>Report a condition</Btn><div className="prime"><div className="lane">
    {req.length > 0 && <Card t="Requested by engineers" sub="Do these first" c="pri"><ul className="tasks">{req.map(t => <Li key={t.id} t={t} />)}</ul></Card>}
    <Card t="My rounds" a={<button type="button" className="lnk" onClick={() => go('rounds')}>All rounds</button>}>{G.map(g => { const a = M.filter(t => t.route === g), d = a.filter(t => t.done).length; return <div key={g} className="rt"><div className="vs"><b>{g}</b><span className="mut">{d} of {a.length} done</span></div><div className="cov"><i style={{ width: d / a.length * 100 + '%' }} /></div></div>; })}<ul className="tasks">{rt.map(t => <Li key={t.id} t={t} />)}</ul>{!rt.length && <p className="empty">Your routes are complete.</p>}</Card></div>
    <div className="lane"><Card t="My reports">{O.length ? <ul className="feed svc">{O.map(o => { const r = s.recs.find(r => r.id === o.rec); return <li key={o.id}><span><EqL id={o.eq} /> {o.type}: {o.note}</span><small>{r ? <><RecL id={r.id} /> {STAGES[r.stage].toLowerCase()}</> : 'Recorded on the equipment'}</small></li>; })}</ul> : <p className="empty">Nothing reported this shift.</p>}</Card>
    <Card t="Service on site" c="quiet"><ul className="feed svc">{W.map(r => <li key={r.id}><span><RecL id={r.id} /> {r.title}</span><small>{r.stage === 5 ? 'In progress' : stamp(r.eta, s.now)}</small></li>)}</ul></Card>
    <Card t="From the last shift" a={<button type="button" className="lnk" onClick={() => go('rounds-handoff')}>Handoff</button>}><p>{s.notes[0].text}</p><small>{uname(s.notes[0].by)}, {stamp(s.notes[0].t, s.now)}</small></Card></div></div></>;
}

export function Overview() {
  const { s } = useApp(), st = status(s), L = insights(s), m = mode(s), role = USERS[s.user].role, B = <Banner m={m} st={st} L={L} />, F = <Forecast st={st} />, A = <Attention L={L} st={st} />;
  if (role === 'technician') return <div className="ov tech">{B}<Shift st={st} m={m} /></div>;
  if (role === 'manager') return <div className="ov">{B}<Kpis st={st} mgr /><div className="prime"><div className="lane"><Approvals />{m === 'incident' && <Impact st={st} />}{m === 'recovery' && riskClosing(s) && <Closure compact />}{m !== 'normal' && F}{m === 'emerging' && <ResponseCard />}{m === 'normal' && <Improve />}{m !== 'incident' && <Outcomes />}</div><div className="lane"><Sla st={st} m={m} />{m === 'incident' && <ResponseCard />}<Owners />{m !== 'incident' && <ServiceCard mgr />}</div></div><Changes />{m === 'incident' && <details className="routine"><summary>Routine activity</summary><div className="prime"><ServiceCard mgr /><Outcomes /></div></details>}{m === 'normal' && <HealthCard />}</div>;
  if (m === 'normal') return <div className="ov">{B}<Kpis st={st} /><HealthCard /><div className="prime"><div className="lane"><Limits st={st} /><Improve /><Changes /></div><div className="lane">{A}<Upcoming />{toVerify(s).length > 0 && <Verifying />}</div></div></div>;
  if (m === 'incident') return <div className="ov">{B}<Kpis st={st} /><div className="prime"><div className="lane"><Impact st={st} />{F}</div><div className="lane"><ResponseCard />{A}</div></div><Changes /><details className="routine"><summary>Routine activity</summary><div className="prime"><ServiceCard /><HealthCard /></div></details></div>;
  if (m === 'recovery') return <div className="ov">{B}<Kpis st={st} /><div className="prime"><div className="lane">{riskClosing(s) && <Closure compact />}{F}</div><div className="lane"><Verifying /><Attention L={L} st={st} title="Follow-up" /></div></div><Changes /><HealthCard /></div>;
  return <div className="ov">{B}<Kpis st={st} /><div className="prime"><div className="lane">{F}<Changes /></div><div className="lane"><ResponseCard />{A}<ServiceCard /></div></div><HealthCard /></div>;
}
