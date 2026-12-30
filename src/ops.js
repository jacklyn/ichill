import { EQUIP, EQ, HALLS, TYPES, STAGES, clock, demandAt, demandHi, demandLo, capAt, outlook, units, points, hallD, eqView, noise, healed, totalCap } from './model.js';
import { evFor } from './insights.js';
import { status } from './store.js';

/* ---------- Response options for the cooling risk ---------- */
export const OPTIONS = [
  { id: 'defer', name: 'Delay the next Hall D batch to 21:00', short: 'Delay batch', lead: 20, eff: 'Lowers demand by about 0.6 MW', needs: 'Customer agrees to move the job', who: 'Operations manager with the Hall D customer', trade: 'Relies on a third party. The load returns after 21:00, when the plant has margin.', conf: 'Medium', confWhy: 'The size comes from the customer’s job profile, not a test.', left: 'CH-03 stays degraded and CH-05 stays offline.', temp: 1, ops: 1, how: 'Customer confirmation', driver: 'halld' },
  { id: 'reset', name: 'Raise the chilled-water supply setpoint by 2 °F', short: 'Raise setpoint', lead: 10, eff: 'Adds about 0.2 MW of capacity', needs: 'SOP-CHW-012 and rack inlets below 80 °F', who: 'Critical facilities engineer, in the BMS', trade: 'Hall B supply air is already near its upper range, so watch rack inlets.', conf: 'Medium to high', confWhy: 'Matches how the plant responded to a setpoint change in June.', left: 'Too small to hold N+1 by itself.', temp: 1, ops: 1, how: 'BMS change reference' },
  { id: 'ch5', name: 'Return CH-05 from maintenance', short: 'CH-05 back', lead: 160, abs: 1, eff: 'Adds 1.6 MW', needs: 'Controls board delivered and a test run passed', who: 'Peachtree', trade: 'Do not shorten maintenance steps to gain time.', conf: 'Medium', confWhy: 'The 17:00 time is the provider’s estimate and depends on a delivery.', left: 'CH-03 stays degraded.', rec: 'INV-1040', driver: 'ch05' },
  { id: 'clean', name: 'Clean the CH-03 condenser tubes now', short: 'Clean CH-03', lead: 390, eff: 'Restores about 0.6 MW, after the work', needs: 'CH-03 isolated for 6 hours', who: 'Service provider with two technicians', trade: 'Removes 2.3 MW while demand is climbing.', conf: 'Medium', confWhy: 'Fouling is suspected, not confirmed.', left: 'N+1 is lost while the work is under way.', eq: 'CH-03', driver: 'ch03' },
];
OPTIONS[2].who = 'Tallow Creek Mechanical, on site';
export const lead = (s, o) => o.abs ? Math.max(0, o.lead - s.now) : o.lead;
export const leadText = (s, o) => { const m = lead(s, o); return m >= 120 && !o.abs ? `About ${Math.round(m / 60 * 2) / 2} h` : o.abs ? `Due about ${clock(o.lead)}` : `About ${m} min`; };
export function evaluate(s, sel) {
  const a = outlook(s), b = outlook(s, evFor(s, sel)), limit = status(s).over ? 0 : a.mid ?? a.early;
  return { base: a, o: b, gain: b.minGap - a.minGap, saved: a.lost - b.lost, limit };
}
/* available: can act before the limit. late: arrives after it. unsafe: makes the margin worse */
export function optionState(s, o) {
  const done = { defer: s.ev.defer != null, reset: s.ev.reset != null, ch5: s.ev.ch5 != null, clean: s.ev.ch3fix != null }[o.id], e = evaluate(s, [o.id]);
  if (done) return { k: 'done', t: 'Already in place', e };
  if (e.gain < -0.05) return { k: 'unsafe', t: 'Not safe in this window', e };
  if (e.limit == null) return { k: 'open', t: 'No limit forecast', e };
  if (status(s).over) return e.saved > 5 ? { k: 'open', t: 'Shortens the shortfall', e } : { k: 'late', t: 'Little effect on this shortfall', e };
  return lead(s, o) <= e.limit ? { k: 'open', t: 'Can act in time', e } : { k: 'late', t: 'Too late for this limit', e };
}
export const held = o => o.lost ? 'no' : o.early != null ? 'thin' : 'yes';
export const dur = m => !m ? 'None' : m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : m + ' min';

/* ---------- Data trust ---------- */
export const SYSTEMS = {
  BMS: { name: 'Building management system', role: 'Equipment readings, operating conditions and controls', lag: 0 },
  DCIM: { name: 'Data center infrastructure management', role: 'IT load, rack conditions and capacity', lag: 2 },
  CMMS: { name: 'Maintenance management', role: 'Work orders, maintenance records and service status', lag: 6 },
};
export const sysOf = p => /DCIM/.test(p.src) ? 'DCIM' : /CMMS/.test(p.src) ? 'CMMS' : /Round|Handheld/.test(p.src) ? 'Manual' : 'BMS';
export const updated = (s, p) => p.v == null ? null : p.q !== 'Good' ? p.src.replace(/^.*?, /, '') : clock(s.now - (SYSTEMS[sysOf(p)]?.lag || 0));
export const basisOf = p => p.v == null ? 'No data' : p.q === 'Manual' ? 'Manual' : /Estimated|Derived/.test(p.src) ? 'Estimated' : 'Measured';
export function coverage(ids, s) {
  let good = 0, total = 0; const gaps = [];
  for (const id of ids) for (const p of points(id, s)) { if (p.v == null && /Unit /.test(p.why || '')) continue; total++; if (p.q === 'Good') good++; else gaps.push({ id, name: p.name, q: p.q, why: p.v == null ? p.why : 'Last value from ' + p.src }); }
  return { good, total, gaps };
}
export const DATA_FOR = { capacity: ['CH-01', 'CH-02', 'CH-03', 'CH-04', 'CT-01', 'CT-02', 'CT-03', 'CT-04', 'CDU-D1', 'CDU-D2', 'CDU-D3', 'CDU-D4'] };
export const GAP_EFFECT = { capacity: 'Heat rejection at CT-04 is assumed, not measured. A tower fault there would not show up in this forecast.', pump: 'Only one wireless sensor supports this trend.', pue: 'About 200 kW cannot be placed without more submeters.', ch03: 'No gaps affect this conclusion.' };

/* CMMS mirrors service status; iChill keeps the investigation */
export const wo = r => r.sr ? { id: 'WO-' + (+r.sr.slice(3) + 56000), st: ['Requested', 'Requested', 'Requested', 'Requested', 'Scheduled', 'In progress', 'Work complete', 'Closed'][r.stage] } : null;

/* ---------- Halls ---------- */
export function rackTemps(h, s) {
  const H = HALLS.find(x => x.id === h), warm = healed(s, 'CH-03') ? -0.8 : 0;
  return Array.from({ length: 48 }, (_, i) => { const n = noise(h + 'rk' + i, 1); if (i % 17 === 11) return null; return h === 'D' ? 104 + n * 4 : H.inlet + warm + n * 2.2 + (h === 'B' && i > 18 && i < 23 ? 3 : 0); });
}
export const RLIM = h => h === 'D' ? 118 : 80.6;
export const hallState = s => HALLS.map(h => { const r = rackTemps(h.id, s).filter(x => x != null), m = Math.max(...r); return { ...h, max: m, lim: RLIM(h.id), ok: m <= RLIM(h.id), blind: 48 - r.length, load: h.id === 'D' ? hallD(s) : h.it }; });

/* ---------- What happens if a unit fails ---------- */
export function failure(id, s) {
  const e = EQ[id], v = eqView(id, s), d = demandAt(s, s.now), pk = outlook(s).peak, off = !v.run.startsWith('Running');
  if (off) return { t: v.run === 'Standby' ? 'On standby. A failure would remove the reserve for its group.' : 'Already out of service, so a failure changes nothing now.', hit: [], sev: 'low' };
  if (e.type === 'chiller') { const L = totalCap(s, s.now) - units(s, s.now)[id], ok = L >= pk; return { t: `The other chillers could supply ${L.toFixed(1)} MW against ${d.toFixed(1)} MW now and ${pk.toFixed(1)} MW at the forecast peak. ${ok ? 'Halls stay cooled, with no spare chiller left.' : L >= d ? 'Halls stay cooled now, but not at the peak.' : 'There would be a cooling shortfall now.'}`, hit: ['Hall A', 'Hall B', 'Hall C', 'Hall D'], sev: ok ? 'med' : 'high' }; }
  if (e.type === 'chwp' || e.type === 'cwp') { const sb = EQUIP.find(x => x.type === e.type && x.id !== id && eqView(x.id, s).run === 'Standby'); return { t: sb ? `${sb.id} would take over, so cooling continues. There would be no standby ${TYPES[e.type].toLowerCase()} left.` : 'No standby unit is available. Flow would drop to every chiller.', hit: sb ? [sb.id] : ['Hall A', 'Hall B', 'Hall C', 'Hall D'], sev: sb ? 'med' : 'high' }; }
  if (e.type === 'tower') return { t: 'The other three cells would run harder and condenser water would warm. Chiller capacity could drop on a hot afternoon. CT-04 has no live data, so its share is assumed.', hit: ['CH-01', 'CH-02', 'CH-03', 'CH-04'], sev: 'med' };
  if (e.type === 'cdu') { const c = 4.5, h = hallD(s), hp = Math.max(h, pk - 4.3); return { t: `The other three CDUs carry up to ${c} MW. Hall D is at ${h.toFixed(1)} MW now and ${hp.toFixed(1)} MW at the peak.`, hit: ['Hall D'], sev: hp > c ? 'high' : 'med' }; }
  if (e.type === 'crah' || e.type === 'rdhx') { const H = HALLS.find(h => h.id === e.hall), c = H.cap - (e.type === 'crah' ? 0.45 : 0.1); return { t: `Hall ${e.hall} would have ${c.toFixed(2)} MW of room cooling for ${H.it} MW of load.`, hit: ['Hall ' + e.hall], sev: c < H.it ? 'high' : 'low' }; }
  if (e.type === 'crac') return { t: `Would affect ${e.loc.toLowerCase()} only. It does not use the chilled-water loop.`, hit: [], sev: 'med' };
  return { t: 'The paired module would carry the Hall B load. Cooling is not affected.', hit: ['Hall B'], sev: 'med' };
}
const ORD = ['hall', 'unit', 'chwp', 'chiller', 'cwp', 'tower'], rank = t => ({ hall: 0, crah: 1, rdhx: 1, cdu: 1, chwp: 2, chiller: 3, cwp: 4, tower: 5 }[t]);
export function deps(id) {
  const e = EQ[id], r = e ? rank(e.type) : 0, hall = e ? e.hall : id.slice(5), H = HALLS.filter(h => !hall || h.id === hall), ids = t => EQUIP.filter(x => x.type === t).map(x => x.id);
  if (r === undefined) return { up: [], down: [] };
  const lv = [H.map(h => h.name), H.flatMap(h => h.units), ids('chwp'), ids('chiller'), ids('cwp'), ids('tower')];
  return { up: lv.slice(0, r).flat(), down: lv.slice(r + 1).flat(), r };
}
export { demandHi, demandLo, capAt, STAGES, ORD };
