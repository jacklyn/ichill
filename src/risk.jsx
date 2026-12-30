import React, { useState } from 'react';
import { useApp, status, can, log, bell, advance, rec, mode, life, LIFE, closure, riskOpen } from './store.js';
import { clock, uname, demandAt, capAt, measured, effects, schedD, outlook, USERS, STAGES } from './model.js';
import { insights, evFor, capSeries, span, DRIVERS } from './insights.js';
import { OPTIONS, optionState, evaluate, lead, leadText, held, dur, coverage, DATA_FOR, GAP_EFFECT, SYSTEMS } from './ops.js';
import { Icon, Ai, Ask, Btn, Card, Prio, Kind, Tag, Head, Line, RecL, EqL, Fld, Sheet } from './ui.jsx';
import { CapChart } from './pages1.jsx';

const f1 = v => v.toFixed(1), sg = v => (v < -0.04 ? '−' : v > 0.04 ? '+' : '') + Math.abs(v).toFixed(1);
export const optName = k => ({ defer: 'delay the Hall D batch to 21:00', reset: 'raise the chilled-water setpoint 2 °F', ch5: 'press for CH-05’s return', clean: 'clean CH-03' })[k];
export const planName = l => { const t = l.map(optName).join(' and '); return t.charAt(0).toUpperCase() + t.slice(1); };
const HELD = { yes: ['ok', 'N+1 held'], thin: ['med', 'Held, thin margin'], no: ['high', 'N+1 lost'] };
const Held = ({ o }) => { const h = HELD[held(o)]; return <Tag t={h[0]} i={h[0] === 'ok' ? 'ok' : h[0] === 'high' ? 'warn' : 'info'}>{h[1]}</Tag>; };

export function Life() {
  const { s } = useApp(), n = life(s), p = s.plans.capacity, at = [null, p?.t, p?.apT, p?.at, p?.mt, s.risk.res?.t];
  return <ol className="steps lifeb" aria-label="Response progress">{LIFE.map((x, i) => <li key={x} className={i <= n ? 'on' : ''} aria-current={i === n ? 'step' : undefined}>{x}{at[i] != null && i <= n && <small>{clock(at[i])}</small>}</li>)}</ol>;
}

/* One change to the plan: state, record, notification and message together */
export function usePlan() {
  const { s, act, toast } = useApp(), eq = ['CH-03', 'CDU-D1'];
  const mut = (text, msg, f, o = {}) => { act(d => { f(d, d.plans.capacity); log(d, text, { eq, b: o.b }); if (o.bell !== false) bell(d, o.bell || text, o.to || 'insights-capacity', o.sev); }); toast(msg); };
  return {
    submit: (sel, note) => mut('Response plan submitted: ' + sel.map(optName).join(' and '), 'Sent to Marcus Webb for approval', d => {
      const o = outlook(d, evFor(d, sel)), a = outlook(d);
      d.plans.capacity = { sel, note, stage: 'submitted', by: d.user, t: d.now, proj: { peak: o.peak, gap: o.minGap, lost: o.lost }, base: { peak: a.peak, gap: a.minGap, lost: a.lost }, acts: Object.fromEntries(sel.filter(k => OPTIONS.find(x => x.id === k).ops).map(k => [k, null])) };
      if (sel.includes('ch5')) log(d, 'Firm return time requested as part of the response plan', { eq: ['CH-05'], id: 'INV-1040' });
      if (!d.risk.owner) d.risk.owner = d.user;
    }, { b: 'Cooling response plan submitted', bell: 'Response plan is waiting for operations approval', to: 'overview', sev: 'high' }),
    decide: (ok, note) => mut(ok ? 'Response plan approved' + (note ? ' with conditions: ' + note : '') : 'Response plan returned: ' + note, ok ? 'Approved. Nothing has been carried out yet.' : 'Returned to the engineer', (d, p) => { p.stage = ok ? 'approved' : 'declined'; p.ap = d.user; p.apT = d.now; p.cond = note; }, { b: ok ? 'Cooling response plan approved' : 'Cooling response plan returned' }),
    did: (k, ref) => mut(`Action taken: ${optName(k)}${ref ? ' (' + ref + ')' : ''}`, 'Recorded. The outcome still has to be measured.', (d, p) => { p.acts[k] = { t: d.now, by: d.user, ref }; d.ev[k] = d.now; if (Object.values(p.acts).every(Boolean)) { p.stage = 'done'; p.at = d.now; } }, { b: k === 'defer' ? 'Hall D batch delay carried out' : 'Chilled-water setpoint change carried out' }),
    measure: () => mut('Response outcome measured', 'Outcome recorded. The risk stays open until it is verified as resolved.', (d, p) => { const dm = demandAt(d, d.now), nd = demandAt(d, d.now, {}), c = capAt(d, d.now); p.stage = 'measured'; p.mt = d.now; p.result = `Measured ${f1(dm)} MW of demand at ${clock(d.now)}${nd - dm > 0.05 ? `, ${f1(nd - dm)} MW lower than without the plan` : ''}. Limit ${f1(c)} MW.`; }, { b: 'Cooling response outcome measured' }),
    resolve: note => mut('Cooling risk verified as resolved. ' + note, 'Risk verified as resolved', d => { d.risk.res = { t: d.now, by: d.user, note }; d.hadB = null; }, { b: 'Cooling risk verified as resolved' }),
    own: () => mut(`${uname(s.user)} took ownership of the cooling risk`, 'You own this risk', d => { d.risk.owner = d.user; }, { bell: false, b: 'Cooling risk owner assigned' }),
  };
}

/* ---------- Compare ---------- */
function Headroom({ sel }) {
  const { s } = useApp(), n = s.now, mk = ss => { const c = capSeries(s, ss, 360, 60); return { b: c.alt.map(([t, d], i) => [t, c.capAlt[i][1] - d]), band: c.band.map(([t, lo, hi], i) => [t, c.capAlt[i][1] - hi, c.capAlt[i][1] - lo]) }; }, a = mk([]), b = mk(sel), on = sel.length > 0;
  return <Line h={190} now={n} xf={clock} yf={v => (v > 0 ? '+' : '') + v.toFixed(1)} unit="MW" yl="Headroom above N+1, MW thermal" label="Projected cooling headroom" thr={[{ y: 0, label: 'N+1 limit', r: 1 }]} band={{ name: 'Forecast range', pts: b.band }} series={[on && { name: 'No action', color: 'var(--mut)', dash: '6 4', pts: a.b }, { name: on ? 'With selection' : 'No action', color: on ? 'var(--s3)' : 'var(--s1)', dash: '6 4', pts: b.b }].filter(Boolean)} />;
}
function CompareTable({ sel }) {
  const { s } = useApp(), a = outlook(s), open = OPTIONS.filter(o => optionState(s, o).k === 'open' && (o.ops || sel.includes(o.id))), extra = sel.filter(k => !open.some(o => o.id === k)).map(k => OPTIONS.find(o => o.id === k)), cols = [{ h: 'No action', o: a }, ...[...open, ...extra].map(o => ({ h: o.short, o: evaluate(s, [o.id]).o, c: o.conf, r: leadText(s, o) }))];
  if (sel.length > 1) cols.push({ h: 'Your selection', o: evaluate(s, sel).o, me: 1, sel, c: sel.some(k => OPTIONS.find(o => o.id === k).conf === 'Medium') ? 'Medium' : 'Medium to high', r: 'About ' + Math.max(...sel.map(k => lead(s, OPTIONS.find(o => o.id === k)))) + ' min' });
  const mx = Math.max(1, ...cols.map(c => c.o.lost)), row = (l, f) => <tr key={l}><th scope="row">{l}</th>{cols.map(c => <td key={c.h} className={c.me ? "pickc" : ""}>{f(c)}</td>)}</tr>;
  return <div className="scroll"><table className="cmp"><thead><tr><th>Next 6 hours</th>{cols.map(c => <th key={c.h} className={c.me ? "pickc" : ""}>{c.h}</th>)}</tr></thead><tbody>
    {row('Required redundancy', c => <Held o={c.o} />)}{row('Smallest margin', c => <strong className={c.o.minGap < -0.04 ? 'c-high' : ''}>{sg(c.o.minGap)} MW</strong>)}{row('Peak demand', c => f1(c.o.peak) + ' MW')}{row('N+1 limit at peak', c => f1(c.o.peak + capAtPeak(s, c)) + ' MW')}
    {row('Time below N+1', c => <span className="lost">{dur(c.o.lost)}<i aria-hidden="true"><b style={{ width: c.o.lost / mx * 100 + '%' }} /></i></span>)}{row('Ready', c => c.r || '–')}{row('Confidence', c => c.c || (c.h === 'No action' ? 'Medium to high' : '–'))}</tbody></table></div>;
}
const capAtPeak = (s, c) => { const t = c.o.at, ev = c.h === 'No action' ? s.ev : evFor(s, c.me ? c.sel || [] : [OPTIONS.find(o => o.short === c.h)?.id].filter(Boolean)); return capAt(s, t, ev) - demandAt(s, t, ev); };

function Options({ sel, setSel }) {
  const { s, openRec, modal } = useApp(), L = OPTIONS.map(o => ({ ...o, st: optionState(s, o) })), tg = k => setSel(sel.includes(k) ? sel.filter(x => x !== k) : [...sel, k]), A = L.filter(o => o.st.k === 'open'), B = L.filter(o => ['late', 'unsafe', 'done'].includes(o.st.k));
  const opt = o => <li key={o.id} className={sel.includes(o.id) ? 'on' : ''}><label><input type="checkbox" id={'opt-' + o.id} checked={sel.includes(o.id)} disabled={o.st.k === 'done'} onChange={() => tg(o.id)} /><span><strong>{o.name}</strong><span className="ovr"><Tag t={{ open: 'ok', late: 'mute', unsafe: 'crit', done: 'ok' }[o.st.k]} i={{ open: 'ok', late: 'clock', unsafe: 'crit', done: 'ok' }[o.st.k]}>{o.st.t}</Tag><span>{o.eff}</span><span>{leadText(s, o)}</span></span></span></label>
    <details><summary>Requirements and trade-offs</summary><dl><dt>Needs first</dt><dd>{o.needs}</dd><dt>Who</dt><dd>{o.who}</dd><dt>Trade-off</dt><dd>{o.trade}</dd><dt>Risk that remains</dt><dd>{o.left}</dd><dt>Confidence</dt><dd>{o.conf}. {o.confWhy}</dd></dl>{o.rec && <Btn sm onClick={() => openRec(o.rec)}>Open {o.rec}</Btn>}{o.eq && !(s.ev.ch3fix != null) && <Btn sm onClick={() => { const r = s.recs.find(r => r.eq.includes(o.eq) && r.stage < 7); r?.stage >= 3 ? openRec(r.id) : modal('service', { eq: o.eq, title: o.name.replace(' now', ''), ins: 'ch03', recId: r?.id }); }}>Plan this for overnight</Btn>}</details></li>;
  return <><ul className="opts v3">{A.map(opt)}</ul>{!A.length && <p className="note high"><Icon n="warn" />No option can act before the limit. Agree with operations how to run with reduced reserve.</p>}{B.length > 0 && <><h3 className="oh">Not an immediate response</h3><p className="mut">You can still select these to see their effect later in the evening.</p><ul className="opts v3">{B.map(opt)}</ul></>}</>;
}
export function Verdict({ sel }) {
  const { s } = useApp(); if (!sel.length) return null;
  const e = evaluate(s, sel), k = e.gain < -0.05 ? 'crit' : { yes: 'ok', thin: 'med', no: 'high' }[held(e.o)];
  return <p className={'note ' + k}><Icon n={{ crit: 'crit', ok: 'ok', med: 'info', high: 'warn' }[k]} />{k === 'crit' ? 'This makes the shortfall worse. Do not take a large chiller offline while demand is climbing.' : k === 'ok' ? 'N+1 is expected to hold, even at the top of the forecast range.' : k === 'med' ? 'N+1 holds on the central forecast, but the top of the range still reaches the limit.' : e.saved > 0 ? `N+1 is still lost, for ${dur(e.saved)} less than with no action.` : 'N+1 is still lost. Consider combining options.'}</p>;
}

/* ---------- Plan: proposal, decision, execution, outcome ---------- */
function Outcome() {
  const { s } = useApp(), p = s.plans.capacity, a = Math.min(...Object.values(p.acts).filter(Boolean).map(x => x.t)), t0 = Math.min(a - 45, s.now - 60), pts = f => { const o = []; for (let t = t0; t <= s.now; t += 3) o.push([t, f(t)]); if (o.at(-1)[0] !== s.now) o.push([s.now, f(s.now)]); return o; };
  return <Line h={200} xf={clock} yf={f1} unit="MW" yl="Cooling, MW thermal" label="Measured demand after the response" series={[{ name: 'Measured demand', color: 'var(--s1)', pts: pts(t => measured(s, t)) }, { name: 'Projected without the plan', color: 'var(--mut)', dash: '6 4', pts: pts(t => demandAt(s, t, {})) }, { name: 'N+1 limit', color: 'var(--ink)', step: 1, pts: pts(t => capAt(s, t)) }]} />;
}
export function PlanCard() {
  const { s, act, modal } = useApp(), P = usePlan(), p = s.plans.capacity, [ref, setRef] = useState({}), all = p.acts && Object.values(p.acts), done = all?.filter(Boolean).length, ready = p.stage === 'done' && s.now >= p.at + 15;
  return <Card t="Response plan" c="pri" a={p.stage === 'submitted' && <Tag t="med">Awaiting approval</Tag>}>
    <p><strong>{planName(p.sel)}.</strong> <span className="mut">Proposed by {uname(p.by)} at {clock(p.t)}.{p.note && ` “${p.note}”`}</span></p>
    {p.stage === 'submitted' && (can(s, 'approve') ? <Btn p onClick={() => modal('approve', {})}>Review and decide</Btn> : <p className="note"><Icon n="lock" />Marcus Webb has the approval request. No action should be taken yet.</p>)}
    {p.stage === 'approved' && <><p className="note"><Icon n="info" /><span><b>Approved, not carried out.</b> {uname(p.ap)} approved at {clock(p.apT)}.{p.cond && ' Conditions: ' + p.cond}</span></p>
      <ul className="acts2">{Object.entries(p.acts).map(([k, x]) => { const o = OPTIONS.find(q => q.id === k); return <li key={k}><div><strong>{o.name}</strong><small>{o.who}. {o.needs}.</small></div>{x ? <Tag t="ok" i="ok">Done {clock(x.t)}</Tag> : <div className="arow"><input id={'ref-' + k} aria-label={o.how} placeholder={o.how} value={ref[k] || ''} onChange={e => setRef({ ...ref, [k]: e.target.value })} /><Btn p sm disabled={!can(s, 'plan')} onClick={() => P.did(k, ref[k]?.trim())}>Record as done</Btn></div>}</li>; })}{p.sel.includes('ch5') && <li><div><strong>CH-05 return</strong><small>Tracked in <RecL id="INV-1040" /></small></div><Tag>{STAGES[rec(s, 'INV-1040').stage]}</Tag></li>}</ul><p className="mut">Carry out each action through the BMS or the customer, under site procedure. iChill only records it. {done} of {all.length} done.</p></>}
    {['done', 'measured'].includes(p.stage) && <><Outcome /><div className="scroll"><table><thead><tr><th>Check</th><th>Projected</th><th>Measured so far</th></tr></thead><tbody><tr><td>Demand change</td><td>{f1(p.proj.peak - p.base.peak)} MW at peak</td><td>{sg(demandAt(s, s.now) - demandAt(s, s.now, {}))} MW</td></tr><tr><td>Margin to N+1</td><td>{sg(p.proj.gap)} MW smallest</td><td>{sg(capAt(s, s.now) - demandAt(s, s.now))} MW now</td></tr></tbody></table></div></>}
    {p.stage === 'done' && <><p className="note"><Icon n="info" /><span><b>Action taken, not yet proven.</b> {ready ? 'There is enough data to judge the response.' : 'It takes about 15 minutes of readings to judge it.'}</span></p><div className="acts">{!ready && <Btn i="ref" onClick={() => act(d => advance(d, p.at + 15))}>Load data to {clock(p.at + 15)}</Btn>}<Btn p disabled={!ready || !can(s, 'verify')} onClick={P.measure}>Record measured outcome</Btn></div></>}
    {p.stage === 'measured' && <p className="note ok"><Icon n="ok" />{p.result}</p>}
  </Card>;
}
export function Closure({ compact }) {
  const { s, act } = useApp(), P = usePlan(), C = closure(s), ok = C.every(x => x.ok), [n, setN] = useState('');
  if (s.risk.res) return <Card t="Resolution verified"><p className="note ok"><Icon n="ok" />{uname(s.risk.res.by)} closed this risk at {clock(s.risk.res.t)}. {s.risk.res.note}</p></Card>;
  return <Card t={compact ? 'Before this risk can close' : 'Is the underlying risk resolved?'} sub="A completed action is not proof. Each check uses live data."><ul className="chk">{C.map(x => <li key={x.id} className={x.ok ? 'ok' : ''}><Icon n={x.ok ? 'ok' : 'clock'} /><div><strong>{x.t}</strong><p>{x.d} {x.recs?.map(i => <RecL key={i} id={i} />)}</p></div></li>)}</ul>
    {s.ev.ch5 == null && s.now < 160 && <Btn i="ref" onClick={() => act(d => advance(d, 160))}>Load data to {clock(160)}, when CH-05 is due</Btn>}
    {ok && <Fld l="Closing note"><input id="res-note" value={n} onChange={e => setN(e.target.value)} placeholder="Optional" /></Fld>}<div className="acts"><Btn p disabled={!ok || !can(s, 'verify')} onClick={() => P.resolve(n.trim() || 'Margin holds without temporary measures.')}>Verify risk as resolved</Btn>{!ok && <small>{C.filter(x => !x.ok).length} checks left</small>}</div></Card>;
}

export function Approve({ done }) {
  const { s } = useApp(), P = usePlan(), p = s.plans.capacity, [n, setN] = useState(''); if (p?.stage !== 'submitted') return null;
  const e = evaluate(s, p.sel), S = p.sel.map(k => OPTIONS.find(o => o.id === k)), stale = s.now - p.t >= 10;
  return <Sheet wide title="Review response plan" onClose={done} foot={<><Btn disabled={!n.trim()} why={!n.trim() ? 'Add a reason first' : ''} onClick={() => { P.decide(false, n.trim()); done(); }}>Return for changes</Btn><Btn p onClick={() => { P.decide(true, n.trim()); done(); }}>{n.trim() ? 'Approve with conditions' : 'Approve plan'}</Btn></>}>
    <p className="lead"><strong>{planName(p.sel)}.</strong></p><p className="mut">Proposed by {uname(p.by)} at {clock(p.t)}.{p.note && ` “${p.note}”`}</p>
    {stale && <p className="note high"><Icon n="warn" />This was proposed {s.now - p.t} minutes ago. The figures below use the latest data.</p>}
    <div className="scroll"><table className="cmp"><thead><tr><th>Next 6 hours</th><th>If you decline</th><th className="pickc">If carried out</th></tr></thead><tbody><tr><th scope="row">Required redundancy</th><td><Held o={e.base} /></td><td className="pickc"><Held o={e.o} /></td></tr><tr><th scope="row">Smallest margin</th><td>{sg(e.base.minGap)} MW</td><td className="pickc"><strong>{sg(e.o.minGap)} MW</strong></td></tr><tr><th scope="row">Time below N+1</th><td>{dur(e.base.lost)}</td><td className="pickc">{dur(e.o.lost)}</td></tr><tr><th scope="row">Time to act</th><td>{e.limit != null ? e.limit + ' min to the limit' : 'No limit forecast'}</td><td className="pickc">Up to {Math.max(...S.filter(o => o.ops).map(o => o.lead))} min to carry out</td></tr></tbody></table></div>
    <Verdict sel={p.sel} />
    <h3>What you would be accepting</h3><ul className="plain">{S.map(o => <li key={o.id}><b>{o.short}:</b> {o.trade}</li>)}<li><b>Still open:</b> CH-03 and CH-05 are not fixed by this plan.</li></ul>
    <Fld l="Conditions or reason" h="Leave blank to approve as proposed. A reason is needed to return it."><textarea id="ap-n" rows="2" value={n} onChange={e => setN(e.target.value)} /></Fld><p className="mut">Approval lets the team act under site procedure. It does not change any equipment.</p><Ask q="Draft a customer advisory for review">Draft a customer advisory</Ask></Sheet>;
}

/* ---------- Why: theoretical against achievable ---------- */
export function Why({ kids }) {
  const { s, go } = useApp(), x = effects(s), lo = Math.min(0, x.margin) - 0.15, hi = x.plan + 0.1, pc = v => (v - lo) / (hi - lo) * 100; let run = x.plan; const R = [{ l: 'As planned', n: 'Every chiller healthy, Hall D on schedule', a: 0, b: x.plan, v: sg(x.plan), c: 'base' }];
  if (x.reset) { R.push({ l: 'Setpoint change', n: 'Temporary measure in place', a: run, b: run + x.reset, v: '+0.2', c: 'gain' }); run += x.reset; }
  [...x.L].sort((a, b) => b.v - a.v).forEach(e => { const k = kids.find(i => i.id === e.id); R.push({ id: e.id, l: k?.b.t || e.id, n: k?.rec ? `${k.rec.id}, ${STAGES[k.rec.stage].toLowerCase()}` : 'Not yet investigated', a: run, b: run - e.v, v: '−' + e.v.toFixed(1), c: 'loss' }); run -= e.v; });
  R.push({ l: 'Forecast margin', n: x.margin < -0.04 ? 'Short of N+1' : 'N+1 held', a: 0, b: x.margin, v: sg(x.margin), c: x.margin < -0.04 ? 'short' : 'base', tot: 1 });
  const ach = id => { const o = OPTIONS.find(o => o.driver === id), st = optionState(s, o), v = { halld: 0.6, ch05: 1.6, ch03: 0.6 }[id]; return st.k === 'open' ? [`${sg(x.margin + Math.min(v, x.L.find(e => e.id === id).v))} MW`, `${o.short}, ${leadText(s, o).toLowerCase()}`] : st.k === 'done' ? ['In place', o.short] : ['None in time', `${o.short}: ${leadText(s, o).toLowerCase()}`]; };
  return <Card ai t={x.margin < 0 ? 'Why the margin is short' : 'What is using the margin'} sub={`MW thermal above the N+1 limit at the ${clock(x.T)} forecast peak`} a={<Ask q="Identify the contributing factors">Explain</Ask>}><ul className="wf2">{R.map(q => <li key={q.l} className={q.tot ? 'tot' : ''}><span>{q.id ? <button type="button" className="lnk" onClick={() => go('insights-' + q.id)}>{q.l}</button> : <b>{q.l}</b>}<small>{q.n}</small></span><div aria-hidden="true"><u style={{ left: pc(0) + '%' }} /><i className={q.c} style={{ left: pc(Math.min(q.a, q.b)) + '%', width: Math.max(0.6, Math.abs(pc(q.a) - pc(q.b))) + '%' }} /></div><strong className={q.c === 'short' ? 'c-high' : ''}>{q.v}</strong></li>)}</ul>
    {x.L.length > 0 && riskOpen(s) && <div className="scroll"><table className="stack"><thead><tr><th>Contributing factor</th><th>Margin if it vanished (theoretical)</th><th>Margin from an available action (estimate)</th></tr></thead><tbody>{x.L.map(e => { const a = ach(e.id); return <tr key={e.id}><td>{kids.find(k => k.id === e.id)?.b.t || e.id}</td><td>{sg(e.alone)} MW</td><td><strong>{a[0]}</strong> <small>{a[1]}</small></td></tr>; })}</tbody></table></div>}
    <p className="mut">Hall D is compared with the customer’s schedule of {schedD(x.T).toFixed(1)} MW at that time. CH-03 capacity is an estimate.</p></Card>;
}

export function DataBehind({ id, ids }) {
  const { s, go } = useApp(), c = coverage(ids, s), p = c.good / c.total;
  return <Card t="Data behind this" a={<button type="button" className="lnk" onClick={() => go('data')}>Data sources</button>}><p>{c.good} of {c.total} readings are live{p < 0.95 ? '' : ', enough for this conclusion'}.</p><div className="cov" aria-hidden="true"><i style={{ width: p * 100 + '%' }} /></div>
    {c.gaps.length > 0 && <ul className="feed svc">{c.gaps.slice(0, 4).map(g => <li key={g.id + g.name}><span><EqL id={g.id} /> {g.name}</span><small>{g.q}. {g.why}</small></li>)}</ul>}{GAP_EFFECT[id] && <p className="mut">{GAP_EFFECT[id]}</p>}<p className="mut">BMS {clock(s.now)}, DCIM {clock(s.now - SYSTEMS.DCIM.lag)}, CMMS {clock(s.now - SYSTEMS.CMMS.lag)}</p></Card>;
}
export const Checks = ({ i }) => { const { s, modal } = useApp(); return <Card t="Checks to assign"><ul className="rows">{i.verify.map(v => { const t = s.tasks.find(t => t.title === v && t.ins === i.id); return <li key={v} className="vs"><span>{v}</span>{t ? <Tag t={t.done ? t.done.ok ? 'ok' : 'high' : 'mute'}>{t.done ? 'Done, ' + (t.done.ok ? 'normal' : 'abnormal') : 'With ' + uname(t.who).split(' ')[0]}</Tag> : <Btn sm disabled={!can(s, 'assign')} onClick={() => modal('assign', { eq: i.veq, title: v, opts: i.verify, recId: i.rec?.stage < 6 ? i.rec.id : null, ins: i.id })}>Assign</Btn>}</li>; })}</ul></Card>; };
export const FieldObs = ({ eq }) => { const { s, openRec } = useApp(), O = s.obs.filter(o => eq.includes(o.eq)); return O.length ? <Card t="Technician observations"><ul className="rows">{O.map(o => <li key={o.id}><div><strong>{o.type}</strong> on <EqL id={o.eq} /></div><p>{o.note}</p><small>{uname(o.by)}, {clock(o.t)}{o.rec && <> <RecL id={o.rec} /></>}</small></li>)}</ul></Card> : null; };

export function RiskPage({ i, L }) {
  const { s } = useApp(), P = usePlan(), st = status(s), o = st.o, m = mode(s), p = s.plans.capacity, live = p && p.stage !== 'declined', kids = L.filter(x => DRIVERS.includes(x.id) && !x.done), [sel, setSel] = useState([]), [note, setNote] = useState(''), ops = sel.filter(k => OPTIONS.find(x => x.id === k).ops && s.ev[k] == null), bad = sel.length > 0 && evaluate(s, sel).gain < -0.05, [again, setAgain] = useState(false);
  const plan = !live || again;
  const now = <Card><div className="nf"><div><h3>Now</h3><p className="big1">{f1(st.dem)} <i>of {f1(st.cap)} MW thermal</i></p><p>{st.over ? 'Below N+1. All halls are still cooled.' : 'Within limits, with N+1 held.'}</p></div><div><h3><Ai />Forecast</h3><p className={'big1' + (o.lost && !st.over ? ' c-high' : '')}>{st.over ? `Peak ${f1(o.peak)} MW` : o.early != null ? span(o, 'min') : 'No limit reached'}</p><p>{o.lost ? `${dur(o.lost)} below N+1 in the next 6 hours, peaking at ${f1(o.peak)} MW near ${clock(o.at)}.` : `Peak ${f1(o.peak)} MW near ${clock(o.at)}, with ${f1(o.minGap)} MW to spare.`}</p></div></div><p className="mut">Below N+1, the plant still cools every hall, but it could not lose a large chiller without a shortfall.</p></Card>;
  return <><Head t={i.b.t} sub={<span className="meta"><Prio s={i.sev} /><span>Owner: {uname(s.risk.owner)}</span><span>Confidence: medium to high</span></span>}><Ask q="Explain this forecast">Explain forecast</Ask>{!s.risk.owner && <Btn disabled={!can(s, 'plan')} onClick={P.own}>Take ownership</Btn>}</Head>
    <Card c="lifec"><Life /></Card>
    <div className="cols"><div className="col">
      {now}
      {live && <PlanCard />}
      {m !== 'emerging' && m !== 'incident' && (life(s) > 0 || s.hadB != null) && <Closure />}
      {p?.stage === 'declined' && <p className="note high"><Icon n="warn" />{uname(p.ap)} returned the last plan: {p.cond}</p>}
      {live && riskOpen(s) && !again && ['done', 'measured'].includes(p.stage) && <Btn onClick={() => setAgain(true)}>Plan a further response</Btn>}
      {plan && <Card ai t="Compare responses" sub="Projections, not outcomes. Select one or more to see them combined." a={sel.length > 1 && <Ask q="Explain the difference between the selected interventions">Explain difference</Ask>}>
        <Options sel={sel} setSel={setSel} /><Verdict sel={sel} /><CompareTable sel={sel} /><CapChart sel={sel} h={260} /><Headroom sel={sel} />
        {riskOpen(s) && <div className="plan"><Fld l="Note for the approver"><input id="plan-note" value={note} onChange={e => setNote(e.target.value)} placeholder="Customer contact, procedure reference, conditions" /></Fld><Btn p disabled={!ops.length || bad || !can(s, 'plan')} onClick={() => { P.submit(sel, note.trim()); setSel([]); setAgain(false); }}>Submit plan for approval</Btn>{bad ? <small>Remove the CH-03 cleaning option first.</small> : !ops.length && <small>Select the batch delay or the setpoint change to build a plan.</small>}</div>}</Card>}
      {!plan && riskOpen(s) && <Card ai t="Demand and capacity forecast"><CapChart h={260} sel={['submitted', 'approved'].includes(p.stage) ? p.sel : []} /></Card>}
      <Why kids={kids} />
      <Card t="Supporting evidence"><div className="scroll"><table className="stack"><thead><tr><th>Signal</th><th>Value</th><th>Source</th><th>Basis</th></tr></thead><tbody>{i.evidence.map(e => <tr key={e.l}><td>{e.l}</td><td><strong>{e.v}</strong></td><td>{e.src}</td><td><Kind k={e.k} /></td></tr>)}</tbody></table></div></Card>
    </div><div className="col side"><Checks i={i} /><FieldObs eq={['CH-03', 'CH-05', 'CDU-D1', 'CDU-D2', 'CDU-D3', 'CDU-D4']} /><DataBehind id="capacity" ids={DATA_FOR.capacity} /><Card t="What we don’t know"><ul className="plain">{i.unc.map(u => <li key={u}>{u}</li>)}</ul></Card></div></div></>;
}
