import { createContext, useContext } from 'react';
import { EQ, STAGES, demandAt, capAt, stamp, clock, uname, USERS, outlook, healed, points, fmt } from './model.js';
export const Ctx = createContext(null);
export const useApp = () => useContext(Ctx);

const F = {
  chiller: [['appr', 'Condenser approach', '°F', 'appr'], ['oil', 'Oil level in sight glass', '%']],
  tower: [['lwt', 'Leaving water temperature', '°F', 'lwt'], ['lvl', 'Basin level', '%', 'lvl']],
  chwp: [['vib', 'Vibration, drive end (handheld)', 'mm/s', 'vib'], ['brg', 'Bearing temperature (infrared)', '°F', 'brg']],
  cwp: [['vib', 'Vibration, drive end (handheld)', 'mm/s', 'vib'], ['brg', 'Bearing temperature (infrared)', '°F', 'brg']],
  crah: [['sat', 'Supply air temperature', '°F', 'sat'], ['fdp', 'Filter differential pressure', 'in. w.c.']],
  crac: [['sat', 'Supply air temperature', '°F', 'sat']], rdhx: [['oat', 'Leaving air temperature', '°F', 'oat']],
  cdu: [['sup', 'Coolant supply temperature', '°F', 'sup'], ['dp', 'Filter differential pressure', 'psi', 'dp']],
  ups: [['eta', 'Efficiency on front panel', '%', 'eta']],
};
export const fieldsFor = id => F[EQ[id].type];
const CK = {
  chiller: ['Listen for unusual compressor or gear noise', 'Check for oil or refrigerant traces', 'Confirm panel shows no local alarms'],
  tower: ['Look for scale or debris on the fill', 'Check fan, gearbox and drift eliminators', 'Confirm basin is clear'],
  chwp: ['Listen and feel for vibration or bearing noise', 'Check mechanical seal for leaks', 'Check coupling guard is secure'],
  cwp: ['Listen and feel for vibration or bearing noise', 'Check mechanical seal for leaks', 'Check coupling guard is secure'],
  crah: ['Check filters and condensate pan', 'Listen for fan bearing noise'], crac: ['Check filters and condensate pan'],
  rdhx: ['Check door seals and hoses for leaks'], cdu: ['Check hoses and manifold for leaks', 'Confirm reservoir level'], ups: ['Confirm operating mode on front panel'],
};
export const checksFor = id => CK[EQ[id].type];
const T = (id, route, eq, who, o = {}) => ({ id, route, eq, who, title: 'Routine inspection', pr: 'Routine', done: null, ...o });
const L = (t, who, text, k = 'human') => ({ t, who, text, k });

export const seed = () => ({
  v: 3, now: 0, risk: { owner: null, res: null }, hadB: null, drafts: [], user: 'priya', seq: 100, ev: {}, fix: {}, plans: {}, read: 0,
  recs: [
    { id: 'INV-1042', title: 'CH-03 losing efficiency and capacity', eq: ['CH-03'], stage: 1, owner: 'priya', pr: 'High', ins: 'ch03', impact: 'Lowers cooling available with N+1 held from 8.7 to 8.1 MW.', diag: ['Condenser approach 9.2 °F against 3.1 to 3.6 °F on peers', 'Efficiency 0.86 kW/ton against 0.56 to 0.59 on peers'], cause: 'Suspected condenser tube fouling. Not confirmed.', log: [L(-1720, 'system', 'Opened from insight: condenser approach above 6 °F for 48 hours', 'system'), L(-1690, 'priya', 'Took ownership. Compared against CH-01 and CH-02 at matching load.'), L(-300, 'priya', 'Sensor drift not ruled out. A manual approach reading would separate fouling from a bad sensor.')] },
    { id: 'INV-1039', title: 'UPS-B1 and B2 still in double conversion', eq: ['UPS-B1', 'UPS-B2'], stage: 0, owner: null, pr: 'Medium', ins: 'pue', impact: 'About 90 kW of extra losses. No effect on protection of the load.', diag: ['Efficiency 92.1% and 92.3% since Aug 12, against 98.5% before'], cause: 'Eco mode was not restored after battery work, according to the CMMS close-out.', log: [L(-3010, 'system', 'Opened from the CMMS: work order closed without the eco mode step ticked', 'system')] },
    { id: 'INV-1040', sr: 'SR-2217', title: 'CH-05 annual preventive maintenance', eq: ['CH-05'], stage: 5, owner: 'marcus', pr: 'Medium', ins: 'ch05', impact: 'CH-05 (1.6 MW) is unavailable as backup until the work closes.', diag: ['Controls retrofit running past the planned 12:00 finish'], cause: 'Planned maintenance', provider: 'Tallow Creek Mechanical (authorized third party)', eta: -400, log: [L(-1500, 'marcus', 'Service scheduled for Aug 18, 07:40.'), L(-400, 'luis', 'Provider on site. CH-05 isolated under MOP-CH-011.'), L(-140, 'luis', 'Provider reports a controls board on back-order from the local depot. New estimate 17:00.')] },
    { id: 'INV-1036', sr: 'SR-2214', title: 'CRAH-C2 valve actuator sticking', eq: ['CRAH-C2'], stage: 6, owner: 'priya', pr: 'Low', impact: 'Hall C kept temperature on its other units. No SLA effect.', diag: ['Valve stuck near 40% for two hours on Aug 16'], cause: 'Actuator failure, found on inspection', provider: 'Corvane Commercial Service', eta: -1500, findings: 'Actuator replaced and stroked 0 to 100%.', log: [L(-3300, 'luis', 'Reported valve not following its command.'), L(-1500, 'luis', 'Corvane technician on site.'), L(-1380, 'luis', 'Actuator replaced. Waiting for 24 hours of trend before verification.')] },
    { id: 'INV-1041', sr: 'SR-2220', title: 'CDU-D3 filter change', eq: ['CDU-D3'], stage: 4, owner: 'priya', pr: 'Low', impact: 'Hall D keeps N+1 on its three other CDUs during the work.', diag: ['Filter differential pressure 5.6 psi, change-out limit 8 psi'], cause: 'Normal loading', provider: 'In-house facilities team', eta: 1120, log: [L(-1600, 'priya', 'Scheduled for Aug 19, 09:00 under MOP-LIQ-008.')] },
    { id: 'INV-1031', sr: 'SR-2209', title: 'CT-01 fill cleaning', eq: ['CT-01'], stage: 7, owner: 'priya', pr: 'Low', impact: 'Tower approach had risen 1.5 °F.', diag: ['Approach 8.6 °F before, 7.3 °F after'], cause: 'Scale on fill, confirmed on inspection', provider: 'Tallow Creek Mechanical (authorized third party)', eta: -6200, findings: 'Fill descaled. Blowdown setpoint corrected.', verified: 'Approach improved 1.3 °F at matching wet bulb over 48 hours.', log: [L(-6200, 'luis', 'Cleaning completed.'), L(-3400, 'priya', 'Verified: approach improved 1.3 °F over 48 hours.')] },
  ],
  tasks: [
    T('T-01', 'Chiller plant', 'CH-01', 'dana', { done: { t: -310, by: 'dana', ok: true, r: { appr: '3.2', oil: '55' }, note: 'Normal.' } }),
    T('T-02', 'Chiller plant', 'CH-02', 'dana', { done: { t: -304, by: 'dana', ok: true, r: { appr: '3.3', oil: '52' }, note: 'Normal.' } }),
    T('T-03', 'Chiller plant', 'CH-04', 'dana'), T('T-04', 'Chiller plant', 'CT-04', 'dana', { title: 'Manual reading: no BMS connection' }),
    T('T-05', 'Pump gallery', 'CHWP-01', 'dana'), T('T-06', 'Pump gallery', 'CHWP-02', 'dana'), T('T-07', 'Pump gallery', 'CHWP-03', 'dana', { title: 'Vibration reading: last one is 7 days old' }), T('T-08', 'Pump gallery', 'CWP-01', 'dana'),
    T('T-09', 'Data halls', 'CRAH-A2', 'luis', { done: { t: -200, by: 'luis', ok: true, r: { sat: '66.1', fdp: '0.4' }, note: '' } }), T('T-10', 'Data halls', 'CRAH-B3', 'luis'), T('T-11', 'Data halls', 'RDHX-C1', 'luis'), T('T-12', 'Data halls', 'CDU-D3', 'luis'),
  ],
  obs: [{ id: 'OBS-88', eq: 'CT-04', type: 'Visual', sev: 'Minor', note: 'Light surface rust on ladder bracket. No action needed before next PM.', by: 'dana', t: -340, photo: 0 }],
  feed: [
    { t: -470, who: 'luis', text: 'Night shift handed over. No critical events.', eq: [], k: 'human' },
    { t: -400, who: 'luis', text: 'CH-05 isolated for annual maintenance', eq: ['CH-05'], rec: 'INV-1040', k: 'human' },
    { t: -310, who: 'dana', text: 'Routine inspection complete, normal', eq: ['CH-01'], k: 'human' },
    { t: -304, who: 'dana', text: 'Routine inspection complete, normal', eq: ['CH-02'], k: 'human' },
    { t: -75, who: 'system', text: 'Hall D load passed the customer schedule by 10%', eq: ['CDU-D1', 'CDU-D2'], k: 'measured' },
  ],
  notes: [{ t: -470, by: 'luis', text: 'CHWP-02 sounded a little rougher than CHWP-01 at 04:30. No alarm on the BMS. Worth a listen on the day round.' }],
  bells: [
    { n: 1, t: -4, text: 'Cooling reserve forecast to fall below N+1 within the hour', to: 'insights-capacity', sev: 'high' },
    { n: 2, t: -75, text: 'Hall D load is running above the customer schedule', to: 'insights-halld', sev: 'med' },
    { n: 3, t: -140, text: 'CH-05 maintenance now expected to finish at 17:00', to: 'service-inv-1040', sev: 'med' },
  ],
});

/* ---------- Draft helpers (mutate a cloned state) ---------- */
export const rec = (d, id) => d.recs.find(r => r.id === id);
export const openRec = (d, eq) => d.recs.find(r => r.stage < 7 && r.eq.includes(eq));
export function log(d, text, { eq = [], id = null, k = 'human', who = d.user, b } = {}) {
  d.feed.push({ t: d.now, who, text, eq, rec: id, k, b });
  if (id) rec(d, id).log.push({ t: d.now, who, text, k });
}
export const bell = (d, text, to, sev = 'med') => d.bells.push({ n: ++d.seq, t: d.now, text, to, sev });
export function advance(d, to) {
  const pm = d.recs.find(r => r.id === 'INV-1040');
  if (d.ev.ch5 == null && pm?.stage === 5 && to >= 160) {
    const keep = d.now; d.ev.ch5 = 160; d.fix['CH-05'] = 160; d.now = Math.max(keep, 160); pm.stage = 6; pm.findings = 'Annual maintenance finished. Controls board replaced and test run passed.';
    log(d, 'Provider reports CH-05 maintenance complete. Unit available again', { eq: ['CH-05'], id: 'INV-1040', who: 'system', k: 'system' }); bell(d, 'CH-05 is available again and ready for verification', 'service-inv-1040'); d.now = keep;
  }
  let hit = null;
  for (let t = d.now; t <= to; t++) if (demandAt(d, t) > capAt(d, t) + 1e-6) { hit = t; break; }
  if (hit != null && d.breach == null) { const keep = d.now; d.now = hit; d.breach = hit; d.hadB = d.hadB ?? hit; d.risk.res = null; log(d, 'Cooling demand passed the capacity available with N+1 held', { b: 'Cooling demand passed the N+1 limit', eq: ['CH-03'], k: 'measured', who: 'system' }); bell(d, 'Cooling demand is above the N+1 reserve limit', 'insights-capacity', 'high'); d.now = keep; }
  d.now = Math.max(d.now, to);
  if (d.breach != null && demandAt(d, d.now) <= capAt(d, d.now)) { log(d, 'Cooling reserve is back within N+1', { b: 'Cooling margin back within N+1', eq: ['CH-03'], k: 'measured', who: 'system' }); d.breach = null; }
}
export function newRec(d, { title, eq, pr = 'Medium', impact = '', diag = [], cause = 'Not yet known', ins = null, owner = null, stage = 0 }) {
  const id = 'INV-' + (1043 + d.recs.filter(r => +r.id.slice(4) > 1042).length);
  d.recs.unshift({ id, title, eq, stage, owner, pr, impact, diag, cause, ins, log: [] });
  log(d, 'Investigation opened: ' + title, { eq, id, b: `${id} opened on ${eq[0]}` });
  bell(d, id + ' opened: ' + title, 'service-' + id.toLowerCase());
  return id;
}
export function setStage(d, id, st, note) { const r = rec(d, id); r.stage = st; log(d, note || 'Moved to ' + STAGES[st].toLowerCase(), { eq: r.eq, id }); }
export function addTask(d, { eq, title, why, who, pr = 'Priority', recId, ins }) {
  const id = 'T-' + (++d.seq);
  d.tasks.unshift({ id, route: 'Verification requests', eq, who, title, why, pr, rec: recId || null, ins: ins || null, by: d.user, done: null });
  if (recId) { const r = rec(d, recId); if (r.stage < 2) r.stage = 2; log(d, `Verification requested from ${uname(who)}: ${title}`, { eq: [eq], id: recId }); }
  else log(d, `Verification requested from ${uname(who)}: ${title}`, { eq: [eq] });
  bell(d, `Verification request for ${eq}: ${title}`, 'rounds');
  return id;
}
export function readingText(eq, r) { return fieldsFor(eq).filter(f => r[f[0]]).map(f => `${f[1].replace(/ \(.*/, '').toLowerCase()} ${r[f[0]]} ${f[2]}`).join(', '); }
export function finishTask(d, id, { ok, r, note, photo }) {
  const t = d.tasks.find(x => x.id === id); t.done = { t: d.now, by: d.user, ok, r, note, photo };
  const txt = readingText(t.eq, r), line = `${t.title}: ${ok ? 'normal' : 'abnormal condition found'}${txt ? ' (' + txt + ')' : ''}${note ? '. ' + note : ''}`;
  const o = t.rec || openRec(d, t.eq)?.id;
  if (t.rec) {
    const c = rec(d, t.rec); if (c.stage === 2 && !d.tasks.some(x => x.rec === c.id && !x.done)) c.stage = 1;
    c.diag.push(`Field check by ${uname(d.user)}, ${stamp(d.now, d.now)}: ${ok ? 'normal' : 'abnormal'}${txt ? ', ' + txt : ''}`);
    log(d, line, { eq: [t.eq], id: c.id, b: `${t.eq} check: ${ok ? 'normal' : 'abnormal'}` }); bell(d, `${c.id}: verification complete on ${t.eq}`, 'service-' + c.id.toLowerCase());
  } else log(d, line, { eq: [t.eq], id: o && !ok ? o : null, b: `${t.eq} check: ${ok ? 'normal' : 'abnormal'}` });
}
export function addObs(d, { eq, type, sev, note, photo, r = {} }, escalate) {
  const id = 'OBS-' + (89 + d.obs.length - 1), o = { id, eq, type, sev, note, photo, by: d.user, t: d.now, r };
  d.obs.unshift(o);
  const line = `${type} reported on ${eq}, ${sev.toLowerCase()}${note ? ': ' + note : ''}`;
  let c = openRec(d, eq);
  if (escalate && !c) {
    const cid = newRec(d, { title: `${type} reported on ${eq}`, eq: [eq], pr: sev === 'Severe' ? 'High' : 'Medium', impact: impactOf(eq), ins: eq === 'CHWP-02' ? 'pump' : null, diag: [`Technician observation: ${note || type}`, ...telemetryDiag(d, eq)], cause: 'Not yet known. Observation and telemetry only.' });
    c = rec(d, cid);
  } else if (c) c.diag.push('Technician observation: ' + (note || type));
  o.rec = c?.id || null;
  log(d, line, { eq: [eq], id: c?.id, b: `${type} reported on ${eq}` }); if (escalate) bell(d, `${uname(d.user)} escalated ${eq}: ${type.toLowerCase()}`, 'service-' + c.id.toLowerCase(), sev === 'Severe' ? 'high' : 'med');
  return c?.id;
}
export const telemetryDiag = (s, eq) => points(eq, s).filter(p => p.v != null && (p.warn && p.v >= p.warn || p.hi != null && p.v > p.hi || p.lo != null && p.v < p.lo)).map(p => `${p.name} ${fmt(p)} ${p.unit} (${p.src})`);
export function impactOf(eq) {
  return { chiller: 'Reduces chilled-water capacity for every hall.', chwp: 'CHWP-04 is on standby. Losing one more running pump would use up the pump reserve.', cwp: 'CWP-04 is on standby and can take over.', tower: 'Reduces heat rejection. Three cells carry the current load.', crah: `Hall ${EQ[eq].hall} keeps temperature on its other units at current load.`, cdu: 'Hall D keeps N+1 on three CDUs at current load.', ups: 'Affects losses in Hall B. Load protection is unchanged.' }[EQ[eq].type] || 'Local effect only.';
}
export function startWork(d, id) {
  const r = rec(d, id); advance(d, Math.max(d.now, r.eta)); r.stage = 5;
  if (r.eq.includes('CH-03')) { d.ev.ch3off = d.now; d.ev.ch3fix = null; }
  log(d, `${r.provider} on site, work started${r.eq.includes('CHWP-02') ? '. CHWP-04 running in its place' : ''}`, { eq: r.eq, id });
}
export function finishWork(d, id, findings, cause) {
  const r = rec(d, id), dur = r.eq.includes('CH-03') ? 360 : r.eq.includes('CH-05') ? 60 : 45;
  advance(d, d.now + dur); r.stage = 6; r.findings = findings; if (cause) r.cause = cause;
  for (const e of r.eq) d.fix[e] = d.now;
  if (r.eq.includes('CH-03')) d.ev.ch3fix = d.now;
  if (r.eq.includes('CH-05')) d.ev.ch5 = d.now;
  if (r.eq.includes('UPS-B1')) d.ev.eco = d.now;
  log(d, 'Work complete. Findings: ' + findings, { eq: r.eq, id, b: `${r.eq[0]} work complete` }); bell(d, `${r.id} is ready for performance verification`, 'service-' + r.id.toLowerCase());
}
export function verify(d, id, note) { const r = rec(d, id); r.stage = 7; r.verified = note; d.obs.forEach(o => { if (o.rec === id) o.closed = true; }); log(d, 'Resolution verified. ' + note, { eq: r.eq, id }); }

/* ---------- Site status ---------- */
export function status(s) {
  const o = outlook(s), dem = demandAt(s, s.now), cap = capAt(s, s.now), over = dem > cap + 1e-6;
  return { o, dem, cap, over, head: cap - dem, level: over ? 'crit' : o.mid != null || o.early != null ? 'high' : 'ok' };
}
/* ---------- Response to the cooling risk ----------
   Each step is a separate fact. Nothing moves on by itself. */
export const LIFE = ['Risk detected', 'Response proposed', 'Response approved', 'Action taken', 'Outcome measured', 'Resolution verified'];
export const PEAK_HI = 8.79; // today's forecast peak, top of its range
export function closure(s) {
  const p = s.plans.capacity, st = status(s), perm = capAt(s, s.now, { ...s.ev, reset: null }), back = [];
  if (s.ev.ch5 != null) back.push('INV-1040'); if (s.ev.ch3fix != null) back.push('INV-1042');
  const wait = back.filter(i => rec(s, i)?.stage < 7), live = p && ['submitted', 'approved', 'done', 'measured'].includes(p.stage);
  return [
    { id: 'out', t: live ? 'Response outcome measured' : 'N+1 margin restored', ok: live ? p.stage === 'measured' : !st.over && st.o.mid == null, d: live ? p.stage === 'measured' ? p.result : 'The plan is not yet measured against live data.' : `${st.head.toFixed(1)} MW above the limit now.` },
    { id: 'perm', t: 'Margin holds without temporary measures', ok: perm >= PEAK_HI, d: `Repeating today’s peak needs up to ${PEAK_HI.toFixed(1)} MW. The plant can supply ${perm.toFixed(1)} MW with N+1 held${s.ev.ch5 == null ? ', and CH-05 is still offline' : ''}.` },
    { id: 'ver', t: 'Returned equipment verified', ok: back.length > 0 && !wait.length, d: !back.length ? 'No contributing equipment has been returned yet.' : wait.length ? 'Waiting for verification.' : 'Performance checked after the work.', recs: wait },
  ];
}
export function life(s) {
  const p = s.plans.capacity; if (s.risk.res) return 5;
  return p ? { submitted: 1, approved: 2, done: 3, measured: 4 }[p.stage] ?? 0 : 0;
}
const acted = s => ['done', 'measured'].includes(s.plans.capacity?.stage);
/* normal, emerging, incident or recovery: read from the data, never set by hand */
export function mode(s) {
  const st = status(s);
  if (st.over) return 'incident';
  if (st.o.mid != null || st.o.early != null && !acted(s) && !s.risk.res) return 'emerging';
  if ((acted(s) || s.hadB != null) && !s.risk.res) return 'recovery';
  return s.recs.some(r => r.stage === 6 && r.pr !== 'Low') ? 'recovery' : 'normal';
}
export const riskOpen = s => ['emerging', 'incident'].includes(mode(s));
export const riskClosing = s => !riskOpen(s) && !s.risk.res && (acted(s) || s.hadB != null);
export const toVerify = s => s.recs.filter(r => r.stage === 6);
export const inMin = (s, a) => clock(s.now + a);
export const can = (s, what) => {
  const r = USERS[s.user].role;
  return { approve: r === 'manager', eng: r === 'engineer', plan: r !== 'technician', service: r !== 'technician', verify: r !== 'technician', assign: r !== 'technician' }[what];
};
