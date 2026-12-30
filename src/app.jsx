import React, { useState, useEffect, useRef, useCallback } from 'react';
import { createRoot } from 'react-dom/client';
import { Ctx, seed, advance, addTask, addObs, newRec, log, bell, rec, status, can, impactOf, telemetryDiag, openRec as findOpen, fieldsFor } from './store.js';
import { USERS, EQUIP, EQ, TYPES, PROVIDERS, clock, stamp, day, uname, demandAt } from './model.js';
import { Icon, Ai, Btn, Sheet, Fld, Seg, Tag } from './ui.jsx';
import { Overview } from './overview.jsx';
import { Insights, Thermal, Energy } from './pages1.jsx';
import { Equipment, EquipDetail, Rounds, Service, RecDetail, Reports, OBS, Photos } from './pages2.jsx';
import { Willis, DraftReview } from './willis.jsx';
import { Approve } from './risk.jsx';
import { Data } from './data.jsx';

const NAV = [['overview', 'Overview', 'home'], ['insights', 'Insights', 'bulb'], ['thermal', 'Thermal management', 'flow'], ['energy', 'Energy', 'bolt'], ['equipment', 'Equipment', 'box'], ['rounds', 'Rounds', 'clip'], ['service', 'Service and maintenance', 'tool'], ['reports', 'Reports', 'doc']];
const PG = { overview: Overview, insights: Insights, thermal: Thermal, energy: Energy, equipment: Equipment, rounds: Rounds, service: Service, reports: Reports, data: Data };
const parse = () => { const h = location.hash.slice(1), i = h.indexOf('-'), p = i < 0 ? h : h.slice(0, i); return PG[p] ? [p, i < 0 ? null : h.slice(i + 1)] : ['overview', null]; };
const KEY = 'ichill-session-3';
const load = d => { if (d?.v === 3) return d; try { const x = JSON.parse(sessionStorage.getItem(KEY)); if (x?.v === 3) return x; } catch { /* storage unavailable */ } return seed(); };

function App({ data }) {
  const [s, set] = useState(() => load(data)), [route, setRoute] = useState(parse), [stack, setStack] = useState([]), [md, setMd] = useState(null), [toasts, setT] = useState([]), [w, setW] = useState(false), [pop, setPop] = useState(null), [more, setMore] = useState(false), [pend, setPend] = useState(null);
  const cur = useRef(s), pos = useRef({}), here = useRef(location.hash), back = useRef(false), tn = useRef(0);
  cur.current = s;
  useEffect(() => { try { sessionStorage.setItem(KEY, JSON.stringify(s)); } catch { /* storage unavailable */ } }, [s]);
  useEffect(() => { window.claude?.hot?.snapshot?.(() => cur.current); }, []);
  useEffect(() => { try { history.scrollRestoration = 'manual'; } catch { /* not allowed */ }
    const f = () => { const n = parse(), old = here.current; here.current = location.hash; setRoute(n); setStack([]); setPop(null); setMore(false); const y = back.current ? 0 : pos.current[location.hash] || 0; back.current = false; requestAnimationFrame(() => requestAnimationFrame(() => scrollTo(0, y))); void old; };
    addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); }, []);
  useEffect(() => { const f = () => { pos.current[location.hash] = scrollY; }; addEventListener('scroll', f, { passive: true }); return () => removeEventListener('scroll', f); }, []);
  useEffect(() => { if (!pop) return; const f = e => { if (e.type === 'keydown' ? e.key === 'Escape' : !e.target.closest('.popw')) setPop(null); }; addEventListener('mousedown', f); addEventListener('keydown', f); return () => { removeEventListener('mousedown', f); removeEventListener('keydown', f); }; }, [pop]);
  const go = useCallback(h => { setStack([]); setPop(null); setMore(false); if (matchMedia('(max-width:999px)').matches) setW(false); if (location.hash.slice(1) !== h) { back.current = true; location.hash = h; } }, []);
  const act = f => set(o => { const n = structuredClone(o); f(n); return n; });
  const toast = m => { const k = ++tn.current; setT(t => [...t.slice(-2), { k, m }]); setTimeout(() => setT(t => t.filter(x => x.k !== k)), 4500); };
  const push = x => setStack(z => z.at(-1)?.id === x.id ? z : [...z, x]);
  const ctx = { s, act, go, toast, openEq: id => push({ t: 'eq', id }), openRec: id => push({ t: 'rec', id }), close: () => setStack([]), modal: (t, p) => setMd({ t, p }), setWillis: setW, ask: q => { setPend(p => ({ q, n: (p?.n || 0) + 1 })); setW(true); } };
  const P = PG[route[0]], u = USERS[s.user], st = status(s), top = stack.at(-1), un = s.bells.filter(b => b.n > s.read).length, req = s.tasks.filter(t => !t.done && t.route === 'Verification requests').length, ap = u.role === 'manager' ? (s.plans.capacity?.stage === 'submitted') + s.drafts.filter(d => d.st === 'review').length : 0, nb = { overview: ap || null, insights: st.level !== 'ok' && u.role !== 'technician' ? '!' : null, rounds: u.role === 'technician' && req || null };
  const nav = NAV.map(([k, l, i]) => <a key={k} href={'#' + k} aria-current={route[0] === k ? 'page' : undefined} onClick={e => { e.preventDefault(); go(k); }}><Icon n={i} />{l}{nb[k] && <b>{nb[k]}</b>}</a>);
  return <Ctx.Provider value={ctx}><div className={'app' + (w ? ' wo' : '')}>
    <nav className="sidebar" aria-label="Main"><div className="logo">iChill</div>{nav}<a href="#data" className="dsl" aria-current={route[0] === 'data' ? 'page' : undefined} onClick={e => { e.preventDefault(); go('data'); }}><Icon n="flow" />Data sources</a><p className="foot"><Icon n="lock" s={15} />Runs on site. BMS, DCIM and CMMS stay in charge.</p><p className="foot">Fictional site and sample data.</p></nav>
    <div className="body">
      <header className="top">
        <div className="popw"><button type="button" className="site" aria-expanded={pop === 'site'} onClick={() => setPop(pop === 'site' ? null : 'site')}><span><strong>ATL1</strong><small>Lithia Springs, GA</small></span><Icon n="down" s={14} /></button>
          {pop === 'site' && <div className="pop"><button type="button" aria-current="true" onClick={() => setPop(null)}><Icon n="ok" /><span>ATL1 Lithia Springs<small>4 halls, 7.4 MW IT</small></span></button>{['ATL2 Douglasville', 'CLT1 Charlotte'].map(x => <button type="button" key={x} disabled><Icon n="lock" /><span>{x}<small>Not in your access. Ask your site administrator.</small></span></button>)}</div>}</div>
        <button type="button" className="fresh" onClick={() => { act(d => advance(d, d.now + 5)); toast('Data refreshed to ' + clock(s.now + 5)); }} title="Load the next 5 minutes of data"><Icon n="ref" s={16} /><span>Data at {clock(s.now)}<small>{day(s.now)}</small></span></button>
        <span className="sp" />
        <button type="button" className={'wb' + (w ? ' on' : '')} aria-pressed={w} onClick={() => setW(!w)}><Ai s={18} label="AI assistant" /><span>Ask Willis</span></button>
        <div className="popw"><button type="button" className="ib" aria-label={`Notifications, ${un} new`} aria-expanded={pop === 'bell'} onClick={() => { setPop(pop === 'bell' ? null : 'bell'); }}><Icon n="bell" s={20} />{un > 0 && <b className="cnt">{un}</b>}</button>
          {pop === 'bell' && <div className="pop r"><div className="ph2"><strong>Notifications</strong><button type="button" className="lnk" onClick={() => act(d => { d.read = Math.max(...d.bells.map(b => b.n)); })}>Mark all read</button></div><div className="nl">{s.bells.slice().reverse().map(b => <button type="button" key={b.n} onClick={() => { act(d => { d.read = Math.max(d.read, b.n); }); go(b.to); }}><Icon n={b.sev === 'high' ? 'warn' : 'info'} /><span className={b.n > s.read ? 'new' : ''}>{b.text}<small>{stamp(b.t, s.now)}</small></span></button>)}</div></div>}</div>
        <div className="popw"><button type="button" className="me" aria-label={`Signed in as ${u.name}`} aria-expanded={pop === 'me'} onClick={() => setPop(pop === 'me' ? null : 'me')}><i>{u.ini}</i><span>{u.name}<small>{u.title}</small></span></button>
          {pop === 'me' && <div className="pop r"><div className="ph2"><strong>Switch user</strong></div>{Object.values(USERS).map(x => <button type="button" key={x.id} aria-current={x.id === s.user} onClick={() => { act(d => { d.user = x.id; }); setPop(null); toast(`Signed in as ${x.name}`); go('overview'); }}><i className="av">{x.ini}</i><span>{x.name}<small>{x.title}</small></span></button>)}<button type="button" onClick={() => { set(seed()); setPop(null); setStack([]); toast('Session data restored'); go('overview'); }}><Icon n="ref" /><span>Restore starting data<small>Clears changes made in this session</small></span></button></div>}</div>
      </header>
      <main><P id={route[1]} key={route[0] + (/^(health|data)-/.test(route[1]) ? route[1] : '')} />{route[1] && !['halls', 'forecast', 'done', 'handoff'].includes(route[1]) && !/^(health|data)-/.test(route[1]) && <p className="bk"><button type="button" className="lnk" onClick={() => go(route[0])}><Icon n="back" s={15} />All {NAV.find(n => n[0] === route[0])[1].toLowerCase()}</button></p>}</main>
    </div>
    {w && <Willis pend={pend} route={route} ctxEq={top?.t === 'eq' ? top.id : null} ctxRec={top?.t === 'rec' ? top.id : null} />}
    <nav className="tabbar" aria-label="Main, mobile">{(u.role === 'technician' ? [['overview', 'My shift', 'home'], ['rounds', 'Rounds', 'clip'], ['equipment', 'Equipment', 'box'], ['service', 'Service', 'tool']] : [['overview', 'Overview', 'home'], ['insights', 'Insights', 'bulb'], ['thermal', 'Thermal', 'flow'], ['service', 'Service', 'tool']]).map(([k, l, i]) => <button type="button" key={k} aria-current={route[0] === k ? 'page' : undefined} onClick={() => go(k)}><Icon n={i} s={21} />{l}{nb[k] && <b className="cnt">{nb[k]}</b>}</button>)}<button type="button" aria-expanded={more} onClick={() => setMore(true)}><Icon n="more" s={21} />More</button></nav>
    {more && <Sheet title="Menu" onClose={() => setMore(false)}><div className="mnav">{nav}</div><button type="button" className="lnk" onClick={() => go('data')}>Data sources</button><p className="mut">Fictional site and sample data.</p></Sheet>}
    {top && <Sheet side wide key={stack.length + top.id} title={top.t === 'eq' ? `${top.id} ${TYPES[EQ[top.id].type]}` : `${top.id} ${rec(s, top.id).title}`} onClose={() => setStack([])}>{stack.length > 1 && <button type="button" className="lnk bk" onClick={() => setStack(stack.slice(0, -1))}><Icon n="back" s={15} />Back to {stack.at(-2).id}</button>}{top.t === 'eq' ? <EquipDetail id={top.id} /> : <RecDetail id={top.id} />}</Sheet>}
    {md && <Modal {...md} done={() => setMd(null)} />}
    <div className="toasts" role="status">{toasts.map(t => <div key={t.k}><Icon n="ok" />{t.m}</div>)}</div>
  </div></Ctx.Provider>;
}

const EqSel = ({ id, v, on }) => <select id={id} value={v} onChange={e => on(e.target.value)}><option value="" disabled>Choose equipment</option>{Object.entries(TYPES).map(([k, l]) => <optgroup key={k} label={l}>{EQUIP.filter(e => e.type === k).map(e => <option key={e.id} value={e.id}>{e.id}, {e.loc}</option>)}</optgroup>)}</select>;
function Modal({ t, p, done }) { const M = { assign: Assign, report: Report, newrec: NewRec, service: Svc, approve: Approve, draft: DraftReview }[t]; return <M p={p} done={done} />; }

function Assign({ p, done }) {
  const { s, act, toast } = React.useContext(Ctx), O = [...new Set(p.opts || [p.title])], [ti, setTi] = useState(p.title), [who, setWho] = useState('dana'), [why, setWhy] = useState(''), [pr, setPr] = useState('Priority'), dup = s.tasks.find(x => !x.done && x.title === ti && x.eq === p.eq);
  return <Sheet title={`Assign a check on ${p.eq}`} onClose={done} foot={<><Btn onClick={done}>Cancel</Btn><Btn p disabled={!!dup} onClick={() => { act(d => addTask(d, { eq: p.eq, title: ti, why, who, pr, recId: p.recId, ins: p.ins })); toast(`Added to ${uname(who)}’s rounds`); done(); }}>Assign check</Btn></>}>
    <Fld l="What to check"><select id="as-t" value={ti} onChange={e => setTi(e.target.value)}>{O.map(o => <option key={o}>{o}</option>)}</select></Fld><Fld l="Technician"><select id="as-w" value={who} onChange={e => setWho(e.target.value)}>{Object.values(USERS).filter(u => u.role === 'technician').map(u => <option key={u.id} value={u.id}>{u.name}, {s.tasks.filter(x => x.who === u.id && !x.done).length} open checks</option>)}</select></Fld>
    <div className="fld"><span>Priority</span><Seg label="Priority" v={pr} on={setPr} items={[['Priority', 'Before next round'], ['Urgent', 'Urgent']]} /></div><Fld l="Context for the technician"><textarea id="as-y" rows="3" value={why} onChange={e => setWhy(e.target.value)} placeholder="What you suspect and what would settle it" /></Fld>
    {dup && <p className="note high">This check is already with {uname(dup.who)}.</p>}{p.recId && <p className="mut">The result will be added to {p.recId}.</p>}</Sheet>;
}
function Report({ p, done }) {
  const { s, act, toast, openRec } = React.useContext(Ctx), [eq, setEq] = useState(p.eq || ''), [ty, setTy] = useState('Vibration'), [sev, setSev] = useState('Moderate'), [note, setNote] = useState(''), [ph, setPh] = useState(0), [esc, setEsc] = useState(true), [r, setR] = useState({}), op = eq && findOpen(s, eq);
  const send = () => { const d = structuredClone(s), id = addObs(d, { eq, type: ty, sev, note, photo: ph, r }, esc); act(d => { addObs(d, { eq, type: ty, sev, note, photo: ph, r }, esc); }); toast(id ? `Recorded on ${eq} and ${id}` : `Recorded on ${eq}`); done(); if (esc && id) openRec(id); };
  return <Sheet title="Report a condition" onClose={done} foot={<><Btn onClick={done}>Cancel</Btn><Btn p disabled={!eq || !note.trim()} onClick={send}>{esc ? 'Report and escalate' : 'Report'}</Btn></>}>
    <p className="mut">Report anything unusual, with or without an alarm. If there is immediate danger, follow the site emergency procedure first.</p>
    <Fld l="Equipment"><EqSel id="rp-eq" v={eq} on={setEq} /></Fld><div className="two"><Fld l="What is it?"><select id="rp-ty" value={ty} onChange={e => setTy(e.target.value)}>{OBS.map(o => <option key={o}>{o}</option>)}</select></Fld><div className="fld"><span>How serious?</span><Seg label="Severity" v={sev} on={setSev} items={['Minor', 'Moderate', 'Severe'].map(x => [x, x])} /></div></div>
    <Fld l="Describe it"><textarea id="rp-n" rows="3" value={note} onChange={e => setNote(e.target.value)} placeholder="Where, when and how it compares with the unit next to it" /></Fld>
    {eq && <Fld l={`${fieldsFor(eq)[0][1]}, if you took one`}><div className="unit"><input id="rp-r" inputMode="decimal" value={r[fieldsFor(eq)[0][0]] || ''} onChange={e => setR({ [fieldsFor(eq)[0][0]]: e.target.value.replace(/[^\d.]/g, '') })} /><i>{fieldsFor(eq)[0][2]}</i></div></Fld>}
    {eq && <p className="mut">Attached for you: location, live readings{telemetryDiag(s, eq).length ? ', including ' + telemetryDiag(s, eq)[0].toLowerCase() : ''}, and recent history.</p>}
    <Photos n={ph} set={setPh} /><label className="ckl"><input type="checkbox" id="rp-e" checked={esc} onChange={e => setEsc(e.target.checked)} />Escalate to an engineer</label>{op && <p className="note"><Icon n="info" />{op.id} is already open on {eq}. This will be added to it.</p>}</Sheet>;
}
function NewRec({ p, done }) {
  const { s, act, toast, openRec } = React.useContext(Ctx), [eq, setEq] = useState(p.eq || ''), [ti, setTi] = useState(p.title || ''), [pr, setPr] = useState('Medium'), [ow, setOw] = useState(s.user), op = eq && findOpen(s, eq);
  const mk = d => newRec(d, { title: ti.trim(), eq: [eq], pr, owner: ow || null, impact: p.impact || impactOf(eq), ins: p.ins, diag: p.diag || telemetryDiag(d, eq), stage: 0 });
  return <Sheet title="Open an investigation" onClose={done} foot={<><Btn onClick={done}>Cancel</Btn><Btn p disabled={!eq || !ti.trim()} onClick={() => { const id = mk(structuredClone(s)); act(mk); toast(id + ' opened'); done(); openRec(id); }}>Open investigation</Btn></>}>
    <Fld l="Issue"><input id="nr-t" value={ti} onChange={e => setTi(e.target.value)} placeholder="What seems wrong" /></Fld><Fld l="Equipment"><EqSel id="nr-e" v={eq} on={setEq} /></Fld><div className="two"><Fld l="Priority"><select id="nr-p" value={pr} onChange={e => setPr(e.target.value)}>{['High', 'Medium', 'Low'].map(x => <option key={x}>{x}</option>)}</select></Fld><Fld l="Owner"><select id="nr-o" value={ow} onChange={e => setOw(e.target.value)}><option value="">Unassigned</option>{Object.values(USERS).map(u => <option key={u.id} value={u.id}>{u.name}</option>)}</select></Fld></div>
    {op && <p className="note high"><Icon n="info" />{op.id} is already open on {eq}: {op.title}.</p>}</Sheet>;
}
function Svc({ p, done }) {
  const { s, act, toast, openRec } = React.useContext(Ctx), c3 = p.eq === 'CH-03', S = [[Math.max(25, s.now + 20), 'Next available'], [Math.max(130, s.now + 60), 'This afternoon'], [550, 'Overnight'], [1060, 'Tomorrow morning'], [1990, 'Tomorrow night']].filter((x, i) => x[0] > s.now && (i < 2 ? x[0] < 480 : true)), [pv, setPv] = useState(EQ[p.eq].type === 'ups' ? PROVIDERS[2] : PROVIDERS[0]), [eta, setEta] = useState((c3 ? S.find(x => x[0] === 550) || S.at(-1) : S[0])[0]), [note, setNote] = useState('');
  const lim = 5.8 + (s.ev.ch5 != null ? 1.6 : 0) + (s.ev.reset != null ? 0.2 : 0), pk = e => { let m = 0; for (let t = e; t <= e + 360; t += 5) m = Math.max(m, demandAt(s, t)); return m; };
  const mk = d => { let id = p.recId || findOpen(d, p.eq)?.id; if (!id) id = newRec(d, { title: p.title, eq: [p.eq], impact: impactOf(p.eq), ins: p.ins, diag: p.diag || telemetryDiag(d, p.eq), owner: d.user, stage: 3 }); const r = rec(d, id), was = r.stage === 4; r.sr = r.sr || 'SR-' + (2221 + d.recs.filter(x => x.sr && +x.sr.slice(3) > 2220).length); r.provider = pv; r.eta = eta; r.stage = 4; if (!r.owner) r.owner = d.user; d.tasks = d.tasks.filter(t => t.done || t.rec !== id); log(d, `${was ? 'Service rescheduled' : r.sr + ' created'} with ${pv}, expected ${stamp(eta, d.now)}${note ? '. ' + note : ''}`, { eq: r.eq, id }); bell(d, `${r.sr}: ${pv.replace(/ \(.*/, '')} expected ${stamp(eta, d.now)}`, 'service-' + id.toLowerCase()); return id; };
  return <Sheet title={`Service for ${p.eq}`} onClose={done} foot={<><Btn onClick={done}>Cancel</Btn><Btn p onClick={() => { const id = mk(structuredClone(s)); act(mk); toast(`Service scheduled on ${id}`); done(); openRec(id); }}>Schedule service</Btn></>}>
    <p>{p.title}</p><Fld l="Provider"><select id="sv-p" value={pv} onChange={e => setPv(e.target.value)}>{PROVIDERS.map(x => <option key={x}>{x}</option>)}</select></Fld>
    <div className="fld"><span>Expected arrival</span><div className="slots">{S.map(([t, l]) => { const d = pk(t), bad = c3 && d > lim; return <label key={t} className={eta === t ? 'on' : ''}><input type="radio" name="eta" id={'eta-' + t} checked={eta === t} onChange={() => setEta(t)} /><span><strong>{l}</strong> {stamp(t, s.now)}{c3 && <small className={bad ? 'c-crit' : 'c-ok'}>{bad ? 'Breaks N+1' : 'Keeps N+1'}: up to {d.toFixed(1)} MW demand against {lim.toFixed(1)} MW without CH-03</small>}</span></label>; })}</div></div>
    <Fld l="Notes for the provider"><textarea id="sv-n" rows="2" value={note} onChange={e => setNote(e.target.value)} placeholder="Access, permits, parts" /></Fld><p className="mut">Diagnostics from the investigation go with the request. Work starts only under an approved site procedure.</p></Sheet>;
}
const start = d => createRoot(document.getElementById('root')).render(<App data={d} />);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
