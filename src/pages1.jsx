import React, { useState } from 'react';
import { useApp, status, can, log, bell, advance, rec } from './store.js';
import { EQUIP, EQ, HALLS, TYPES, clock, stamp, uname, eqView, demandAt, capAt, pueNow, pueItems, pueDay, pueExpDay, point, points, fmt, trend, path, units, totalCap, hallD, outlook, noise, healed, day } from './model.js';
import { insights, capSeries, evFor, rng } from './insights.js';
import { Icon, Sev, Health, Kind, Stage, Tag, Btn, Card, EqL, RecL, Tabs, Seg, Head, Stat, Line, HBar, Empty, Fld } from './ui.jsx';

const S1 = 'var(--s1)', S2 = 'var(--s2)', S3 = 'var(--s3)', GR = 'var(--mut)';
const mw = v => v.toFixed(1), f1 = v => v.toFixed(1), f2 = v => v.toFixed(2);
export const dx = s => v => Math.abs(v) < 0.02 ? 'Now' : day(s.now + v * 1440);

export function CapChart({ sel = [], h = 260, hours = 4 }) {
  const { s } = useApp(), c = capSeries(s, sel, hours * 60), alt = sel.length > 0, o = c.out;
  return <Line h={h} now={s.now} xf={clock} yf={mw} unit="MW" label="Cooling demand against capacity, history and forecast"
    zone={!alt && o.early != null && o.early > 0 ? [s.now + o.early, s.now + (o.late ?? o.early + 20)] : null}
    band={{ name: 'Forecast range', pts: c.band }}
    series={[{ name: 'Measured demand', color: S1, pts: c.hist }, { name: alt ? 'Forecast, no action' : 'Forecast demand', color: alt ? GR : S1, dash: '6 4', pts: c.base }, alt && { name: 'Forecast with plan', color: S1, dash: '6 4', pts: c.alt }, { name: 'Capacity with N+1 held', color: S2, pts: c.capBase, step: 1 }, alt && { name: 'Capacity with plan', color: S3, pts: c.capAlt, step: 1 }].filter(Boolean)} />;
}

/* ---------------- Overview ---------------- */
export function Overview() {
  const { s, go } = useApp(), st = status(s), L = insights(s), act = L.filter(i => !i.done), pue = pueNow(s);
  const inv = s.recs.filter(r => r.stage < 7), svc = inv.filter(r => r.stage >= 3), hv = EQUIP.map(e => eqView(e.id, s).health), cnt = k => hv.filter(x => x === k).length;
  const o = st.o, win = o.early != null && o.late != null ? `${clock(s.now + o.early)} and ${clock(s.now + o.late)}` : null;
  const chg = [
    { t: -400, x: 'CH-05 taken offline for annual maintenance. Finish moved from 12:00 to 17:00.', to: 'service-inv-1040', k: 'Confirmed' },
    { t: -75, x: 'Hall D load rose 0.6 MW and passed the customer schedule at 13:05.', to: 'insights-halld', k: 'Measured' },
    { t: -300, x: 'CH-03 condenser approach up another 0.8 °F to 9.2 °F.', to: 'insights-ch03', k: 'Measured' },
    { t: -470, x: 'Night shift noted a rougher sound at CHWP-02. No BMS alarm.', to: 'insights-pump', k: 'Reported' },
    ...s.feed.filter(f => f.t > 0 || f.t === 0 && f.k === 'human').slice(-5).reverse().map(f => ({ t: f.t, x: f.text + (f.eq.length ? ' (' + f.eq.join(', ') + ')' : ''), to: f.rec ? 'service-' + f.rec.toLowerCase() : f.eq[0] ? 'equipment-' + f.eq[0].toLowerCase() : 'overview', k: f.k === 'measured' ? 'Measured' : 'Recorded' })),
  ].sort((a, b) => b.t - a.t).slice(0, 7);
  return <>
    <section className={'brief ' + st.level}>
      <Icon n={{ crit: 'crit', high: 'warn', ok: 'ok' }[st.level]} s={28} />
      <div><h1>{st.level === 'crit' ? 'Cooling every hall, but below required N+1 reserve' : st.level === 'high' ? 'Operating normally, with cooling reserve at risk this afternoon' : 'Operating normally, with cooling reserve holding'}</h1>
        <p>{st.level === 'crit' ? `Demand is ${f2(st.dem)} MW and the N+1 limit is ${f2(st.cap)} MW. No hall is out of its temperature range.` : st.level === 'high' ? `No critical events. Demand is forecast to pass the N+1 limit${win ? ' between ' + win : ' soon'} unless something changes.` : `No critical events. Demand should peak at ${mw(o.peak)} MW, inside the N+1 limit.`}</p></div>
      {st.level !== 'ok' && <Btn p onClick={() => go('insights-capacity')}>Review response options</Btn>}
    </section>
    <div className="stats">
      <button type="button" onClick={() => go('thermal')}><Stat l="Cooling demand" v={mw(st.dem)} u=" MW" n={`${mw(st.cap)} MW available with N+1`} /></button>
      <button type="button" onClick={() => go('insights-capacity')}><Stat l="Headroom above N+1" v={mw(st.head)} u=" MW" n={o.minGap < 0 ? `Forecast low: ${mw(o.minGap)} MW` : `Forecast low: +${mw(o.minGap)} MW`} tone={o.minGap < 0 ? 'high' : 'ok'} /></button>
      <button type="button" onClick={() => go('energy')}><Stat l="PUE, Halls A to C" v={f2(pue)} n={`Expected 1.40, ${Math.round((pue - 1.4) * 4000)} kW over`} tone={pue > 1.5 ? 'high' : ''} /></button>
      <button type="button" onClick={() => go('insights')}><Stat l="Active critical events" v={st.over ? 1 : 0} n={`${act.length} emerging risks`} /></button>
      <button type="button" onClick={() => go('service')}><Stat l="Open investigations" v={inv.length} n={`${svc.length} in service, ${inv.filter(r => !r.owner).length} without an owner`} /></button>
    </div>
    <div className="cols">
      <div className="col">
        <Card t="Needs attention" sub="Ordered by effect on uptime, then by time to respond" a={<Btn sm onClick={() => go('insights')}>All insights</Btn>}>
          <ul className="att">{act.slice(0, 5).map(i => <li key={i.id}>
            <button type="button" className="main" onClick={() => go('insights-' + i.id)}><h3>{i.title}</h3></button>
            <div className="meta"><Sev s={i.sev} /><span><Icon n="clock" s={14} />{i.when}</span><span>{i.eq.slice(0, 4).map(e => <EqL key={e} id={e} />)}</span></div>
            <p>{i.sum}</p><p className="mut">{i.why}</p>
            <div className="nx"><span><b>Next:</b> {i.next}</span><span className="own">{i.id === 'capacity' && s.plans.capacity ? <Tag t="med">Plan {({ submitted: 'awaiting approval', approved: 'approved', done: 'carried out', verified: 'verified', declined: 'declined' })[s.plans.capacity.stage]}</Tag> : i.rec ? <><RecL id={i.rec.id} /><Stage n={i.rec.stage} />{uname(i.rec.owner)}</> : 'No investigation yet'}</span></div>
          </li>)}</ul>
          {!act.length && <Empty>Nothing needs attention right now.</Empty>}
        </Card>
        <Card t="Cooling demand and N+1 limit" sub="Crossing the limit means losing reserve, not losing cooling" a={<Btn sm onClick={() => go('thermal-forecast')}>Capacity forecast</Btn>}><CapChart h={220} /></Card>
      </div>
      <div className="col side">
        <Card t="Since the last shift" sub="Night shift ended 07:00"><ol className="tl">{chg.map((c, i) => <li key={i}><time>{stamp(c.t, s.now)}</time><button type="button" onClick={() => go(c.to)}>{c.x}</button> <Kind k={c.k} /></li>)}</ol></Card>
        <Card t="Equipment health" sub={`${EQUIP.length} units, ${EQUIP.filter(e => e.conn !== 'Connected').length} not fully connected`} a={<Btn sm onClick={() => go('equipment')}>Inventory</Btn>}>
          <div className="hstack" aria-hidden="true">{[['Healthy', 'ok'], ['Watch', 'med'], ['Degraded', 'high'], ['In maintenance', 'low']].map(([k, c]) => <i key={k} className={c} style={{ flex: cnt(k) }} />)}</div>
          <div className="hk">{['Healthy', 'Watch', 'Degraded', 'In maintenance'].map(k => <span key={k}><strong>{cnt(k)}</strong><Health h={k} /></span>)}</div>
        </Card>
        <Card t="Service activity" a={<Btn sm onClick={() => go('service')}>Workspace</Btn>}><ul className="rows">{svc.map(r => <li key={r.id}><div><RecL id={r.id} /> {r.title}</div><div className="meta"><Stage n={r.stage} /><span>{r.provider?.replace(/ \(.*/, '')}</span>{r.stage === 4 && <span>{stamp(r.eta, s.now)}</span>}</div></li>)}</ul></Card>
      </div>
    </div></>;
}

/* ---------------- Insights ---------------- */
const SL = ['Past 14 days', 'Now', 'Next hour', 'Today', 'This week', 'Next 30 days'];
export function Insights({ id }) {
  const { s, go } = useApp(), L = insights(s), [cat, setCat] = useState('all');
  const one = id && L.find(i => i.id === id); if (one) return <Insight i={one} key={id} />;
  const cats = [...new Set(L.map(i => i.cat))], V = L.filter(i => cat === 'all' || i.cat === cat);
  return <><Head t="Predictive insights" sub="What is changing, when it could matter and what you can do about it" >
    <select id="ins-cat" aria-label="Category" value={cat} onChange={e => setCat(e.target.value)}><option value="all">All categories</option>{cats.map(c => <option key={c}>{c}</option>)}</select></Head>
    <Card t="When each risk matters" sub="Solid is observed. Hatched is the forecast window. Select a row to investigate.">
      <div className="gantt"><div className="gh"><span />{SL.map(x => <b key={x}>{x}</b>)}</div>
        {V.map(i => <button type="button" className="gr" key={i.id} onClick={() => go('insights-' + i.id)}><span><strong>{i.title}</strong><em><Sev s={i.sev} />{i.when}</em></span>
          <div className="gt">{SL.map((x, k) => <u key={x} className={k === 1 ? 'now' : ''} />)}{(() => { const [a, b] = i.slot, sd = Math.min(b, 1), hasS = a <= 1; return <>{hasS && <i className={'so ' + i.sev} style={{ left: a / 6 * 100 + '%', width: (sd - a + 1) / 6 * 100 + '%' }} />}{b > 1 && <i className={'ha ' + i.sev} style={{ left: Math.max(a, 2) / 6 * 100 + '%', width: (b - Math.max(a, 2) + 1) / 6 * 100 + '%' }} />}</>; })()}</div></button>)}</div>
    </Card>
    <div className="cards">{V.map(i => <article key={i.id} className="card ins"><div className="meta"><Sev s={i.sev} /><span>{i.cat}</span></div><button type="button" className="main" onClick={() => go('insights-' + i.id)}><h3>{i.title}</h3></button><p>{i.sum}</p><div className="meta"><span>Confidence: {i.conf}</span></div><div className="nx"><span>{i.eq.slice(0, 3).map(e => <EqL key={e} id={e} />)}</span>{i.rec ? <span className="own"><RecL id={i.rec.id} /><Stage n={i.rec.stage} /></span> : null}</div></article>)}</div></>;
}

function Insight({ i }) {
  const { s, go, modal, openRec } = useApp(), plan = s.plans[i.id], [sel, setSel] = useState(plan && ['submitted', 'approved'].includes(plan.stage) ? plan.sel : []), tg = k => setSel(sel.includes(k) ? sel.filter(x => x !== k) : [...sel, k]);
  const [doneV, setDone] = useState({}), opts = i.opts.filter(o => !o.off);
  const X = i.sim === 'cap' ? null : i.sim;
  return <>
    <Head t={i.title} sub={<><Sev s={i.sev} /> {i.when} <span className="dot">Confidence: {i.conf}</span></>}>
      <Btn i="clip" disabled={!can(s, 'assign')} why={!can(s, 'assign') ? 'Engineers and managers assign checks' : ''} onClick={() => modal('assign', { eq: i.veq, title: i.verify[0], opts: i.verify, recId: i.rec?.stage < 6 ? i.rec.id : null, ins: i.id })}>Assign a check</Btn>
      {i.rec ? <Btn i="tool" onClick={() => openRec(i.rec.id)}>{i.rec.id}</Btn> : <Btn i="plus" onClick={() => modal('newrec', { title: i.title, eq: i.eq[0], impact: i.why, ins: i.id, diag: i.evidence.map(e => e.l + ': ' + e.v) })}>Open investigation</Btn>}
    </Head>
    <div className="cols"><div className="col">
      <Card><p className="lead">{i.sum}</p><div className="two"><div><h3>Operational impact</h3><p>{i.why}</p></div><div><h3>Recommended next step</h3><p>{i.next}</p></div></div></Card>
      {i.sim && <Card t={sel.length ? 'Projected outcome with and without action' : X ? (X.name || X.unit) + ', history and forecast' : 'Cooling demand, history and forecast'} sub="The shaded area is forecast. The band shows its likely range.">
        {i.sim === 'cap' ? <CapChart sel={sel} h={300} /> : <Line h={280} now={X.x === 'min' ? s.now : 0} xf={X.x === 'min' ? clock : dx(s)} yf={v => v.toFixed(X.dp)} unit={X.unit === 'PUE' ? '' : X.unit} thr={X.thr} label={i.title} band={{ name: 'Forecast range', pts: X.band }} series={[{ name: 'Measured', color: S1, pts: X.hist }, { name: sel.length ? 'Forecast, no action' : 'Forecast', color: sel.length ? GR : S1, dash: '6 4', pts: X.base }, X.extra && { name: X.extra.name, color: S3, pts: X.extra.pts }, sel.length && { name: 'Forecast with action', color: S3, dash: '6 4', pts: X.alt(sel) }].filter(Boolean)} />}
        {i.sim === 'cap' && <CapCompare sel={sel} />}
      </Card>}
      {opts.length > 0 && <Card t="Potential interventions" sub="Advisory only. iChill does not control equipment. Work follows your approved site procedures.">
        <ul className="opts">{opts.map(o => <li key={o.id} className={sel.includes(o.id) ? 'on' : ''}><label><input type="checkbox" id={'opt-' + o.id} checked={sel.includes(o.id)} onChange={() => tg(o.id)} disabled={!i.sim} /><span><strong>{o.name}</strong><span className="ox"><b>Expected:</b> {o.eff}</span><span className="ox"><b>Lead time:</b> {o.lead}</span><span className="ox"><b>Watch for:</b> {o.risk}</span></span></label>
          {o.via === 'svc' && <SvcBtn eq={o.eq} title={o.name} ins={i.id} diag={i.evidence.slice(0, 3).map(e => e.l + ': ' + e.v)} />}{o.via === 'rec' && <Btn sm onClick={() => openRec(o.rec)}>Open {o.rec}</Btn>}{o.via === 'plan' && <Btn sm onClick={() => go('insights-capacity')}>Add to capacity plan</Btn>}</li>)}</ul>
        {i.id === 'capacity' && <Plan sel={sel} setSel={setSel} opts={opts} />}
      </Card>}
      <Card t="Supporting evidence"><div className="scroll"><table className="stack"><thead><tr><th>Signal</th><th>Value</th><th>Source</th><th>Type</th></tr></thead><tbody>{i.evidence.map(e => <tr key={e.l}><td>{e.l}</td><td><strong>{e.v}</strong></td><td>{e.src}</td><td><Kind k={e.k} /></td></tr>)}</tbody></table></div></Card>
    </div><div className="col side">
      <Card t="Contributing factors"><ul className="rows">{i.factors.map(f => <li key={f[0]}><div><strong>{f[0]}</strong> <Kind k={f[2]} /></div><p>{f[1]}</p></li>)}</ul></Card>
      <Card t="Verification steps"><ul className="rows">{i.verify.map(v => { const t = s.tasks.find(t => t.title === v && t.ins === i.id); return <li key={v} className="vs"><span>{v}</span>{t ? <Tag t={t.done ? 'ok' : 'med'}>{t.done ? 'Done, ' + (t.done.ok ? 'normal' : 'abnormal') : 'With ' + uname(t.who).split(' ')[0]}</Tag> : <Btn sm disabled={!can(s, 'assign')} onClick={() => modal('assign', { eq: i.veq, title: v, opts: i.verify, recId: i.rec?.stage < 6 ? i.rec.id : null, ins: i.id })}>Assign</Btn>}</li>; })}</ul></Card>
      <Card t="What we don’t know"><ul className="plain">{i.unc.map(u => <li key={u}>{u}</li>)}</ul></Card>
      <Card t="Affected equipment"><p className="mut">{i.systems.join(', ')}</p><ul className="rows">{i.eq.map(e => <li key={e} className="vs"><span><EqL id={e} /> {TYPES[EQ[e].type]}</span><Health h={eqView(e, s).health} /></li>)}</ul></Card>
    </div></div></>;
}
function SvcBtn({ eq, title, ins, diag }) {
  const { s, modal, openRec } = useApp(), r = s.recs.find(r => r.eq.includes(eq) && r.stage < 7);
  if (r && r.stage >= 3) return <Btn sm onClick={() => openRec(r.id)}>View {r.sr || r.id}</Btn>;
  return <Btn sm disabled={!can(s, 'service')} why={!can(s, 'service') ? 'Engineers and managers request service' : ''} onClick={() => modal('service', { eq, title, ins, recId: r?.id, diag })}>Request service</Btn>;
}
function CapCompare({ sel }) {
  const { s } = useApp(), a = outlook(s), b = outlook(s, evFor(s, sel)), row = (l, f) => <tr key={l}><td>{l}</td><td>{f(a)}</td>{sel.length > 0 && <td><strong>{f(b)}</strong></td>}</tr>;
  return <><div className="scroll"><table><thead><tr><th>Next 6 hours</th><th>No action</th>{sel.length > 0 && <th>With selected</th>}</tr></thead><tbody>
    {row('Peak demand', o => mw(o.peak) + ' MW')}{row('Smallest margin to N+1', o => (o.minGap > 0 ? '+' : '') + f2(o.minGap) + ' MW')}{row('Limit reached', o => o.mid === 0 ? 'Now' : o.mid == null ? o.early != null ? 'Possible at top of range' : 'Not expected' : 'About ' + clock(s.now + o.mid))}{row('Time below N+1', o => o.lost ? Math.floor(o.lost / 60) + ' h ' + o.lost % 60 + ' min' : 'None')}</tbody></table></div>
    {sel.length > 0 && <p className={'note ' + (b.lost > a.lost || b.minGap < a.minGap - 0.01 ? 'crit' : b.lost ? 'high' : 'ok')}><Icon n={b.lost ? 'warn' : 'ok'} />{b.minGap < a.minGap - 0.01 ? 'This makes the shortfall worse. Do not take a large chiller offline while demand is climbing.' : b.lost ? 'This helps, but demand still passes the N+1 limit. Consider combining options.' : b.early != null ? 'The central forecast holds N+1, though the top of the range could still touch the limit. Adding a second option gives more margin.' : 'The forecast keeps N+1 throughout, including the top of the range.'}</p>}</>;
}
function Plan({ sel, setSel, opts }) {
  const { s, act, toast, go } = useApp(), p = s.plans.capacity, [note, setNote] = useState(''), ops = sel.filter(k => ['defer', 'reset'].includes(k)), bad = sel.includes('clean');
  const nm = k => ({ defer: 'delay the Hall D batch to 21:00', reset: 'raise the chilled-water setpoint 2 °F', ch5: 'press for CH-05 return', clean: 'clean CH-03' })[k], names = l => l.map(nm).join(' and ');
  const mut = (stage, text, msg, f) => { act(d => { const q = d.plans.capacity; q.stage = stage; f?.(d, q); log(d, text, { eq: ['CH-03', 'CDU-D1'] }); bell(d, text, 'insights-capacity'); }); toast(msg); };
  if (!p || ['declined', 'verified'].includes(p.stage)) return <div className="plan">
    {p && <p className={'note ' + (p.stage === 'verified' ? 'ok' : 'high')}><Icon n={p.stage === 'verified' ? 'ok' : 'warn'} />{p.stage === 'verified' ? `Plan verified. ${p.result}` : `Last plan declined by ${uname(p.ap)}.`}</p>}
    <Fld l="Note for the approver" ><input id="plan-note" value={note} onChange={e => setNote(e.target.value)} placeholder="Customer contact, MOP reference, conditions" /></Fld>
    <Btn p disabled={!ops.length || bad || !can(s, 'plan')} onClick={() => { act(d => { d.plans.capacity = { sel, note, stage: 'submitted', by: d.user, t: d.now, peak: outlook(d, evFor(d, sel)).peak }; log(d, 'Capacity plan submitted: ' + names(sel), { eq: ['CH-03', 'CDU-D1'] }); bell(d, 'Capacity plan needs operations manager approval', 'insights-capacity', 'high'); if (sel.includes('ch5')) log(d, 'Firm return time requested as part of the capacity plan', { eq: ['CH-05'], id: 'INV-1040' }); }); toast('Plan sent to Marcus Webb for approval'); }}>Submit plan for approval</Btn>
    {bad ? <small>Remove the CH-03 cleaning option. It cannot be done now with N+1 held.</small> : !ops.length && <small>Select the batch delay or the setpoint change to build a plan.</small>}{!can(s, 'plan') && <small>Engineers and managers submit plans.</small>}
  </div>;
  const ready = p.at != null && s.now >= p.at + 15;
  return <div className="plan"><ol className="steps">{[['submitted', 'Submitted'], ['approved', 'Approved'], ['done', 'Carried out'], ['verified', 'Verified']].map(([k, l], n) => { const c = ['submitted', 'approved', 'done', 'verified'].indexOf(p.stage); return <li key={k} className={n <= c ? 'on' : ''}>{l}</li>; })}</ol>
    <p><strong>Plan:</strong> {names(p.sel)}. Submitted by {uname(p.by)} at {clock(p.t)}.{p.note && ' “' + p.note + '”'}</p>
    {p.stage === 'submitted' && (can(s, 'approve') ? <div className="acts"><Btn p onClick={() => mut('approved', 'Capacity plan approved', 'Plan approved. Operations can now carry it out.', (d, q) => { q.ap = d.user; })}>Approve plan</Btn><Btn onClick={() => mut('declined', 'Capacity plan declined', 'Plan declined', (d, q) => { q.ap = d.user; })}>Decline</Btn></div> : <p className="note"><Icon n="lock" />Waiting for an operations manager to approve. Marcus Webb is on duty.</p>)}
    {p.stage === 'approved' && <><p>Make the change in the BMS or with the customer, following the site procedure. Then record it here.</p><Btn p disabled={!can(s, 'plan')} onClick={() => mut('done', 'Capacity plan recorded as carried out', 'Recorded. Refresh the data to watch the response.', (d, q) => { q.at = d.now; if (q.sel.includes('defer')) d.ev.defer = d.now; if (q.sel.includes('reset')) d.ev.reset = d.now; })}>Record as carried out</Btn></>}
    {p.stage === 'done' && <><p>{ready ? `Demand is ${mw(demandAt(s, s.now))} MW. Without the plan it would be about ${mw(demandAt(s, s.now, {}))} MW.` : 'It takes about 15 minutes of data to judge the response.'}</p><div className="acts">{!ready && <Btn i="ref" onClick={() => act(d => advance(d, p.at + 15))}>Load data to {clock(p.at + 15)}</Btn>}<Btn p disabled={!ready || !can(s, 'verify')} onClick={() => { const r = `Measured demand ${mw(demandAt(s, s.now))} MW against ${mw(capAt(s, s.now))} MW available with N+1 at ${clock(s.now)}.`; mut('verified', 'Capacity plan response verified. ' + r, 'Response verified', (d, q) => { q.result = r; }); setSel([]); }}>Verify response</Btn></div></>}
  </div>;
}

/* ---------------- Thermal ---------------- */
export function Thermal({ id }) {
  const { s, go } = useApp(), tab = ['halls', 'forecast'].includes(id) ? id : 'system', st = status(s);
  return <><Head t="Thermal management" sub="How heat moves from the racks to the roof, and what carries it" />
    <div className="stats four"><div><Stat l="Heat to remove now" v={mw(st.dem)} u=" MW" n={`Halls A to C 4.0, Hall D ${mw(hallD(s))}, other 0.3`} /></div><div><Stat l="Available with N+1 held" v={mw(st.cap)} u=" MW" n={`${mw(totalCap(s, s.now))} MW with every chiller running`} /></div><div><Stat l="Forecast peak" v={mw(st.o.peak)} u=" MW" n={'Near ' + clock(st.o.at)} tone={st.o.minGap < 0 ? 'high' : 'ok'} /></div><div><Stat l="Redundancy" v={st.over ? 'Below N+1' : 'N+1 held'} n="One large chiller can be lost" tone={st.over ? 'crit' : 'ok'} /></div></div>
    <Tabs v={tab} on={k => go(k === 'system' ? 'thermal' : 'thermal-' + k)} items={[['system', 'System map'], ['halls', 'Halls and racks'], ['forecast', 'Capacity forecast']]} />
    {tab === 'system' ? <SystemMap /> : tab === 'halls' ? <Halls /> : <Forecast />}</>;
}
function SystemMap() {
  const { s, openEq, go } = useApp(), [pick, setPick] = useState('CH-03'), hi = pick && path(pick), d = demandAt(s, s.now), p3 = point('CH-03', 'chws', s);
  const node = id => { const e = eqView(id, s), k = points(id, s)[0]; return <button type="button" key={id} className={'node ' + ({ Healthy: 'ok', Watch: 'med', Degraded: 'high', 'In maintenance': 'low' })[e.health] + (pick === id ? ' sel' : '') + (hi && !hi.has(id) ? ' dim' : '')} aria-pressed={pick === id} onClick={() => setPick(pick === id ? null : id)}><b>{id}</b><span>{e.run.startsWith('Running') ? k.v == null ? 'No reading' : fmt(k) + ' ' + k.unit : e.run}</span>{e.health !== 'Healthy' && <em>{e.health}</em>}</button>; };
  const ids = t => EQUIP.filter(e => e.type === t).map(e => e.id), Link = ({ a, b }) => <div className="pipe"><span>{a}</span><svg viewBox="0 0 60 14" aria-hidden="true"><path d="M0 7H54M47 1l7 6-7 6" /></svg><span>{b}</span></div>;
  const loss = id => { const u = units(s, s.now); if (!(id in u)) return null; const l = Object.entries(u).filter(([k]) => k !== id).reduce((a, [, v]) => a + v, 0); return l; };
  const e = pick && eqView(pick, s), L = pick && loss(pick);
  return <><Card t="Chilled-water system" sub="Select a unit to see what it depends on and what it serves">
    <div className="map">
      <div className="stage"><h3>Halls and room cooling</h3>{HALLS.map(h => <div key={h.id} className={'hall' + (hi && !hi.has('Hall ' + h.id) ? ' dim' : '')}><button type="button" className="lnk" onClick={() => go('thermal-halls')}>{h.name}</button><span>{(h.id === 'D' ? hallD(s) : h.it).toFixed(1)} MW, {h.id === 'D' ? 'liquid' : h.id === 'C' ? 'air and rear-door' : 'air'}</span><div className="nodes">{h.units.map(node)}</div></div>)}</div>
      <Link a={`${mw(d)} MW`} b="54 °F return" />
      <div className="stage"><h3>Chilled-water pumps</h3><div className="nodes one">{ids('chwp').map(node)}</div></div>
      <Link a={Math.round(5250 * d / 7.7).toLocaleString() + ' gpm'} b={`${healed(s, 'CH-03') ? 44.2 : 44.6} °F supply`} />
      <div className="stage"><h3>Chillers</h3><div className="nodes one">{ids('chiller').map(node)}</div></div>
      <Link a={`${mw(d * 1.18)} MW with motor heat`} b="90 °F leaving" />
      <div className="stage"><h3>Condenser pumps</h3><div className="nodes one">{ids('cwp').map(node)}</div></div>
      <Link a={Math.round(6600 * d / 7.7).toLocaleString() + ' gpm'} b="80 °F back" />
      <div className="stage"><h3>Cooling towers</h3><div className="nodes one">{ids('tower').map(node)}</div><p className="mut">To outdoors: 91 °F, 75 °F wet bulb</p></div>
    </div></Card>
    {pick && <Card t={`${pick}: what depends on it`} a={<Btn sm onClick={() => openEq(pick)}>Open details</Btn>}><div className="two"><div><h3>{EQ[pick].type === 'chiller' ? 'If this unit were lost now' : 'Role'}</h3>
      {L != null ? <p>{units(s, s.now)[pick] ? <>The other chillers could supply <strong>{mw(L)} MW</strong> against <strong>{mw(d)} MW</strong> of demand now and {mw(status(s).o.peak)} MW at the forecast peak. {L >= status(s).o.peak ? 'Every hall stays cooled.' : L >= d ? 'Halls stay cooled now, but not at the peak.' : 'There would be a shortfall now.'}</> : 'This unit is already out of service, so it adds no capacity.'}</p> : <p>{({ chwp: 'Moves chilled water to every hall. Three of four pumps run, and one is on standby.', cwp: 'Moves condenser water to the towers. Three of four pumps run.', tower: 'Rejects heat outdoors. Four cells share the load.', crah: 'Cools ' + EQ[pick].loc.split(',')[0] + ' air. The hall keeps temperature with one unit off.', cdu: 'Transfers Hall D rack heat to chilled water. Three of four CDUs can carry 4.5 MW.', rdhx: 'Takes heat from high-density racks at the rear door before it reaches the room.' })[EQ[pick].type]}</p>}</div>
      <div><h3>Areas served</h3><p>{EQ[pick].hall ? 'Hall ' + EQ[pick].hall : 'Halls A, B, C and D'}</p><p><Health h={e.health} /> {e.maint}</p></div></div></Card>}</>;
}
function Halls() {
  const { s, openEq } = useApp(), [h, setH] = useState('B'), H = HALLS.find(x => x.id === h), warm = healed(s, 'CH-03') ? -0.8 : 0;
  const racks = Array.from({ length: 48 }, (_, i) => { const n = noise(h + 'rk' + i, 1); if (i % 17 === 11) return null; return h === 'D' ? 104 + n * 4 : H.inlet + warm + n * 2.2 + (h === 'B' && i > 18 && i < 23 ? 3 : 0); }), lim = h === 'D' ? 118 : 80.6, lo = h === 'D' ? 96 : 66, ok = racks.filter(Boolean), it = h === 'D' ? hallD(s) : H.it;
  return <div className="cols"><div className="col"><Card t={h === 'D' ? 'Rack coolant return temperature' : 'Rack inlet temperature'} sub={h === 'D' ? 'Limit 118 °F' : 'ASHRAE recommended range 64.4 to 80.6 °F'} a={<Seg label="Hall" v={h} on={setH} items={HALLS.map(x => [x.id, 'Hall ' + x.id])} />}>
    <div className="racks">{racks.map((r, i) => <div key={i} className={r == null ? 'none' : r > lim ? 'hot' : ''} style={r != null ? { '--p': Math.round(10 + Math.max(0, Math.min(1, (r - lo) / (lim - lo))) * 70) + '%' } : null} title={`Rack ${h}${String(i + 1).padStart(2, '0')}: ${r == null ? 'no sensor' : r.toFixed(1) + ' °F'}`}><span>{h}{String(i + 1).padStart(2, '0')}</span><b>{r == null ? '–' : r.toFixed(0)}</b></div>)}</div>
    <p className="mut">Stronger blue is warmer. Hatched racks have no sensor. Highest reading {Math.max(...ok).toFixed(1)} °F, limit {lim} °F.</p></Card></div>
    <div className="col side"><Card t={H.name} sub={H.kind}><HBar l="Heat load" v={it} max={H.cap} txt={`${it.toFixed(1)} of ${H.cap.toFixed(2).replace(/0$/, '')} MW`} /><HBar l="With one unit off" v={it} max={h === 'D' ? 4.5 : H.cap - 0.45} txt={Math.round(it / (h === 'D' ? 4.5 : H.cap - 0.45) * 100) + '%'} /></Card>
      <Card t="Cooling units"><div className="scroll"><table><thead><tr><th>Unit</th><th>Main reading</th><th>Health</th></tr></thead><tbody>{H.units.map(u => { const p = points(u, s)[0]; return <tr key={u}><td><EqL id={u} /></td><td>{fmt(p)} {p.unit}</td><td><Health h={eqView(u, s).health} /></td></tr>; })}</tbody></table></div></Card></div></div>;
}
function Forecast() {
  const { s, go } = useApp(), [hrs, setH] = useState(6), u = units(s, s.now), mx = Math.max(...Object.values(u)), big = Object.keys(u).find(k => u[k] === mx);
  return <div className="cols"><div className="col"><Card t="Demand against capacity" sub="Demand from the Hall D ramp, IT load and weather" a={<Seg label="Forecast length" v={hrs} on={setH} items={[[2, '2 h'], [6, '6 h'], [12, '12 h']]} />}><CapChart hours={hrs} h={320} /><Btn sm onClick={() => go('insights-capacity')}>Compare response options</Btn></Card></div>
    <div className="col side"><Card t="How the N+1 limit is built" sub="All running chillers, less the largest one">{Object.entries(u).map(([k, v]) => <HBar key={k} l={k} v={v} max={2.9} txt={v ? v.toFixed(1) + ' MW' : 'Out'} tone={k === 'CH-03' && v < 2.9 ? 'high' : ''} />)}<div className="sum"><span>All chillers</span><b>{mw(totalCap(s, s.now))} MW</b></div><div className="sum"><span>Less reserve ({big} size)</span><b>−{mx.toFixed(1)} MW</b></div>{s.ev.reset != null && <div className="sum"><span>Setpoint change</span><b>+0.2 MW</b></div>}<div className="sum tot"><span>Available with N+1</span><b>{mw(capAt(s, s.now))} MW</b></div></Card></div></div>;
}

/* ---------------- Energy ---------------- */
export function Energy() {
  const { s, go, openEq } = useApp(), [r, setR] = useState(14), it = pueItems(s), pue = pueNow(s), over = it.reduce((a, i) => a + i.act - i.exp, 0), tot = 4000 + it.reduce((a, i) => a + i.act, 0), cool = it.filter(i => ['chillers', 'fans', 'pumps', 'towers'].includes(i.k)).reduce((a, i) => a + i.act, 0);
  const H = rng(-r, 0, r === 1 ? 24 : 60), act = x => x === 0 ? pue : (s.fix['CH-03'] != null && x * 1440 + s.now > s.fix['CH-03'] ? pue : pueDay(x + s.now / 1440));
  const ch = ['CH-01', 'CH-02', 'CH-03', 'CH-04'].map(c => [c, point(c, 'eff', s)?.v]);
  return <><Head t="Energy intelligence" sub="Boundary: Halls A to C and their share of the central plant. Hall D is metered to its customer."><Btn onClick={() => go('insights-pue')}>Investigate deviation</Btn></Head>
    <div className="stats"><div><Stat l="PUE now" v={f2(pue)} n="Expected 1.40" tone={pue > 1.46 ? 'high' : 'ok'} /></div><div><Stat l="Facility power" v={(tot / 1000).toFixed(1)} u=" MW" n={`Expected 5.6 MW`} /></div><div><Stat l="IT power" v="4.0" u=" MW" n="Within 2% for 14 days" /></div><div><Stat l="Cooling power" v={(cool / 1000).toFixed(2)} u=" MW" n="Expected 1.23 MW" /></div><div><Stat l="Above expected" v={Math.round(over)} u=" kW" n={`About ${(over * 24 / 1000).toFixed(1)} MWh a day`} tone={over > 300 ? 'high' : ''} /></div></div>
    <div className="cols"><div className="col">
      <Card t="PUE against expected" sub="Expected is adjusted for load and weather" a={<Seg label="Range" v={r} on={setR} items={[[1, '24 h'], [14, '14 d'], [60, '60 d']]} />}><Line h={250} xf={r === 1 ? v => clock(s.now + v * 1440) : dx(s)} yf={f2} label="PUE actual and expected" y={[1.3, 1.7]} series={[{ name: 'Actual', color: S1, pts: H.map(x => [x, act(x)]) }, { name: 'Expected', color: S3, pts: H.map(x => [x, pueExpDay(x)]) }]} /></Card>
      <Card t={`Where the extra ${Math.round(over)} kW is going`} sub="Bar is current power. The marker is what the model expects."><div>{it.map(i => <HBar key={i.k} l={i.name} v={i.act} max={760} mark={i.exp} txt={`${i.act - i.exp > 0 ? '+' : ''}${i.act - i.exp} kW`} tone={i.act - i.exp >= 80 ? 'high' : ''} on={i.eq ? () => openEq(i.eq) : undefined} />)}</div>
        <div className="scroll"><table className="stack"><thead><tr><th>Item</th><th>Now</th><th>Expected</th><th>What we see</th><th>Basis</th></tr></thead><tbody>{it.map(i => <tr key={i.k}><td>{i.name}</td><td>{i.act} kW</td><td>{i.exp} kW</td><td>{i.act === i.exp ? 'In line with expected' : i.note}</td><td><Kind k={i.kind.startsWith('Suspected') ? 'Suspected' : i.kind} /></td></tr>)}</tbody></table></div></Card>
    </div><div className="col side">
      <Card t="Chillers at matching conditions" sub="kW per ton at 55 to 72% load, 79 to 82 °F condenser water. Lower is better.">{ch.map(([c, v]) => <HBar key={c} l={c} v={v ?? 0} max={1} mark={0.58} txt={v == null ? 'Offline' : v.toFixed(2)} tone={v > 0.7 ? 'high' : ''} on={() => openEq(c)} />)}<Btn sm onClick={() => go('equipment-compare-ch-03-ch-01')}>Compare CH-03 with CH-01</Btn></Card>
      <Card t="Same weather, different result" sub="Average PUE by outdoor wet bulb"><div className="scroll"><table><thead><tr><th>Wet bulb</th><th>Jul 1 to Aug 5</th><th>Last 6 days</th></tr></thead><tbody><tr><td>68 to 72 °F</td><td>1.39</td><td>1.53</td></tr><tr><td>72 to 75 °F</td><td>1.40</td><td>1.55</td></tr><tr><td>75 to 78 °F</td><td>1.42</td><td>1.57</td></tr></tbody></table></div><p className="mut">Weather explains about 0.03 of PUE at most.</p></Card>
      <Card t="Savings" sub="Only counted as verified after measured results"><ul className="rows">
        <li><div><strong>CH-03 tube cleaning</strong> <Tag t={healed(s, 'CH-03') ? s.recs.some(x => x.eq.includes('CH-03') && x.stage === 7) ? 'ok' : 'med' : 'mute'}>{healed(s, 'CH-03') ? s.recs.some(x => x.eq.includes('CH-03') && x.stage === 7) ? 'Verified' : 'Awaiting verification' : 'Projected'}</Tag></div><p>About 410 kW. Needs a 6-hour window when N+1 holds without CH-03.</p></li>
        <li><div><strong>UPS-B1 and B2 eco mode</strong> <Tag t={healed(s, 'UPS-B1') ? s.recs.find(x => x.id === 'INV-1039').stage === 7 ? 'ok' : 'med' : 'mute'}>{healed(s, 'UPS-B1') ? s.recs.find(x => x.id === 'INV-1039').stage === 7 ? 'Verified' : 'Awaiting verification' : 'Projected'}</Tag></div><p>About 90 kW. Only after battery health is confirmed.</p></li>
        <li><div><strong>CT-01 fill cleaning</strong> <Tag t="ok">Verified</Tag></div><p>14 kW lower fan power at matching wet bulb over 48 hours.</p></li></ul></Card>
    </div></div></>;
}
