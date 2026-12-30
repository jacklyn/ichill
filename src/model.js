// Facility model. Time t = minutes from Tue 18 Aug 2026 14:20 local.
export const SITE = { id: 'ATL1', name: 'ATL1 Lithia Springs', city: 'Atlanta, GA' };
const T0 = new Date(2026, 7, 18, 14, 20);
export const dt = t => new Date(T0.getTime() + t * 60000);
const p2 = n => String(n).padStart(2, '0');
export const clock = t => { const d = dt(t); return p2(d.getHours()) + ':' + p2(d.getMinutes()); };
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
export const day = t => { const d = dt(t); return MON[d.getMonth()] + ' ' + d.getDate(); };
export const stamp = (t, now = 0) => day(t) === day(now) ? clock(t) : day(t) + ', ' + clock(t);

export const USERS = {
  priya: { id: 'priya', name: 'Priya Raman', role: 'engineer', title: 'Critical facilities engineer', ini: 'PR' },
  marcus: { id: 'marcus', name: 'Marcus Webb', role: 'manager', title: 'Data center operations manager', ini: 'MW' },
  dana: { id: 'dana', name: 'Dana Ortiz', role: 'technician', title: 'Critical facilities technician', ini: 'DO' },
  luis: { id: 'luis', name: 'Luis Herrera', role: 'technician', title: 'Critical facilities technician', ini: 'LH' },
};
export const uname = id => USERS[id]?.name || id || 'Unassigned';
export const PROVIDERS = ['Corvane Commercial Service', 'Tallow Creek Mechanical (authorized third party)', 'In-house facilities team'];
export const STAGES = ['Reported', 'Under investigation', 'Verification requested', 'Service required', 'Service scheduled', 'In progress', 'Resolved', 'Resolution verified'];

const rnd = seed => { let h = 2166136261; for (const c of String(seed)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } h ^= h >>> 13; h = Math.imul(h, 1540483477); h ^= h >>> 15; return ((h >>> 0) % 10000) / 5000 - 1; };
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/* ---------- Equipment ---------- */
export const TYPES = { chiller: 'Chiller', tower: 'Cooling tower', chwp: 'Chilled-water pump', cwp: 'Condenser-water pump', crah: 'CRAH unit', crac: 'CRAC unit', rdhx: 'Rear-door heat exchanger', cdu: 'Coolant distribution unit', ups: 'UPS module' };
const E = (id, type, mfr, model, loc, o = {}) => ({ id, type, mfr, model, loc, name: TYPES[type] + ' ' + id.split('-')[1], conn: 'Connected', run: 'Running', health: 'Healthy', alarms: 0, maint: 'Up to date', nextPm: 'Nov 2026', year: 2021, feeds: [], hall: null, ...o });
const PL = 'Central plant, ', M1 = PL + 'chiller room', M2 = PL + 'pump gallery', RF = 'Roof, tower yard';
export const EQUIP = [
  E('CH-01', 'chiller', 'Corvane', 'CentraFlow 825, 2.9 MW', M1, { nextPm: 'Oct 2026' }),
  E('CH-02', 'chiller', 'Corvane', 'CentraFlow 825, 2.9 MW', M1, { nextPm: 'Oct 2026' }),
  E('CH-03', 'chiller', 'Corvane', 'CentraFlow 825, 2.9 MW', M1, { health: 'Degraded', maint: 'Tube inspection overdue', nextPm: 'Jul 2026' }),
  E('CH-04', 'chiller', 'Haldenroe', 'Meridian C8, 2.9 MW', M1, { year: 2019 }),
  E('CH-05', 'chiller', 'Haldenroe', 'Meridian A4 air-cooled, 1.6 MW', 'Central plant, north pad', { run: 'Out of service', health: 'In maintenance', maint: 'Annual PM in progress', year: 2018, conn: 'Partial' }),
  E('CT-01', 'tower', 'Tarnbrook', 'CrossDraft 40', RF, { year: 2019 }),
  E('CT-02', 'tower', 'Tarnbrook', 'CrossDraft 40', RF, { health: 'Watch', maint: 'Gearbox oil due in 9 days', nextPm: 'Aug 27', year: 2019 }),
  E('CT-03', 'tower', 'Tarnbrook', 'CrossDraft 40', RF, { year: 2019 }),
  E('CT-04', 'tower', 'Kellmist', 'Induced-draft IDX', RF, { conn: 'Manual only', year: 2014, run: 'Running (per last round)' }),
  E('CHWP-01', 'chwp', 'Nordvell', 'NV split case, 75 hp', M2),
  E('CHWP-02', 'chwp', 'Harrow & Finch', 'HF split case, 75 hp', M2, { health: 'Watch', year: 2017 }),
  E('CHWP-03', 'chwp', 'Harrow & Finch', 'HF split case, 75 hp', M2, { conn: 'Partial', year: 2017 }),
  E('CHWP-04', 'chwp', 'Nordvell', 'NV split case, 75 hp', M2, { run: 'Standby' }),
  E('CWP-01', 'cwp', 'Nordvell', 'NV split case, 60 hp', M2),
  E('CWP-02', 'cwp', 'Nordvell', 'NV split case, 60 hp', M2),
  E('CWP-03', 'cwp', 'Harrow & Finch', 'HF split case, 60 hp', M2, { year: 2017 }),
  E('CWP-04', 'cwp', 'Harrow & Finch', 'HF split case, 60 hp', M2, { run: 'Standby', year: 2017 }),
  ...['A1','A2','A3','A4'].map(x => E('CRAH-' + x, 'crah', 'Corvane', 'Computer room air handler, 450 kW', 'Hall A, perimeter', { hall: 'A' })),
  ...['B1','B2','B3','B4'].map(x => E('CRAH-' + x, 'crah', 'Brisendale', 'RoomLine CW, 450 kW', 'Hall B, perimeter', { hall: 'B', year: 2020 })),
  ...['C1','C2','C3'].map(x => E('CRAH-' + x, 'crah', 'Corvane', 'Computer room air handler, 450 kW', 'Hall C, perimeter', { hall: 'C', ...(x === 'C2' ? { maint: 'Repair awaiting verification' } : {}) })),
  E('RDHX-C1', 'rdhx', 'Pellworth', 'Rear-door cooler, row 7', 'Hall C, row 7', { hall: 'C', year: 2023 }),
  E('RDHX-C2', 'rdhx', 'Pellworth', 'Rear-door cooler, row 8', 'Hall C, row 8', { hall: 'C', year: 2023, conn: 'Partial' }),
  ...['D1','D2','D3','D4'].map(x => E('CDU-' + x, 'cdu', x < 'D3' ? 'Corvane' : 'Fluxmere', 'In-row CDU, 1.5 MW', 'Hall D, mechanical aisle', { hall: 'D', year: 2025, ...(x === 'D3' ? { maint: 'Filter change scheduled Aug 19' } : {}) })),
  E('CRAC-E1', 'crac', 'Brisendale', 'RoomLine DX, 105 kW', 'Electrical room 1', { year: 2018 }),
  E('CRAC-E2', 'crac', 'Brisendale', 'RoomLine DX, 105 kW', 'Electrical room 2', { year: 2018, conn: 'Partial' }),
  E('UPS-B1', 'ups', 'Voltane Electric', 'PowerBlock 1000', 'Hall B, electrical room 2', { hall: 'B', health: 'Watch', year: 2020 }),
  E('UPS-B2', 'ups', 'Voltane Electric', 'PowerBlock 1000', 'Hall B, electrical room 2', { hall: 'B', health: 'Watch', year: 2020 }),
];
export const EQ = Object.fromEntries(EQUIP.map(e => [e.id, e]));
export const HALLS = [
  { id: 'A', name: 'Hall A', kind: 'Air-cooled', it: 1.4, units: ['CRAH-A1','CRAH-A2','CRAH-A3','CRAH-A4'], cap: 1.8, inlet: 72.1 },
  { id: 'B', name: 'Hall B', kind: 'Air-cooled', it: 1.3, units: ['CRAH-B1','CRAH-B2','CRAH-B3','CRAH-B4'], cap: 1.8, inlet: 74.6 },
  { id: 'C', name: 'Hall C', kind: 'Air-cooled, rear-door rows', it: 1.3, units: ['CRAH-C1','CRAH-C2','CRAH-C3','RDHX-C1','RDHX-C2'], cap: 1.95, inlet: 73.0 },
  { id: 'D', name: 'Hall D', kind: 'High-density, liquid-cooled', it: 3.4, units: ['CDU-D1','CDU-D2','CDU-D3','CDU-D4'], cap: 6.0, inlet: null },
];
const byType = t => EQUIP.filter(e => e.type === t).map(e => e.id);
export function related(id) {
  const e = EQ[id]; if (!e) return [];
  const m = { chiller: [...byType('chwp'), ...byType('cwp')], tower: [...byType('cwp'), ...byType('chiller')], chwp: [...byType('chiller'), 'CRAH-A1', 'CRAH-B1', 'CRAH-C1', 'CDU-D1'], cwp: [...byType('chiller'), ...byType('tower')], ups: ['UPS-B1', 'UPS-B2', 'CRAC-E2'] };
  if (m[e.type]) return m[e.type].filter(x => x !== id);
  if (e.hall) return [...HALLS.find(h => h.id === e.hall).units.filter(x => x !== id), ...byType('chwp')];
  return e.type === 'crac' ? ['UPS-B1', 'UPS-B2'] : [];
}
/* highlighted upstream and downstream path on the system map */
export function path(id) {
  const e = EQ[id]; if (!e) return null;
  const all = ['chwp','chiller','cwp','tower'].flatMap(byType);
  if (e.hall) return new Set([id, 'Hall ' + e.hall, ...all]);
  return new Set([id, 'Hall A', 'Hall B', 'Hall C', 'Hall D', ...HALLS.flatMap(h => h.units), ...all.filter(x => EQ[x].type !== e.type)]);
}

/* ---------- Plant physics ---------- */
const CH_OK = 2.9;
export function demandAt(s, t, ev = s.ev) {
  let d;
  if (t <= 0) d = 7.7 - 0.6 * Math.min(1, -t / 240);
  else if (t <= 90) d = 7.7 + 0.9 * Math.pow(t / 90, 1.066);
  else if (t <= 240) d = 8.6;
  else if (t <= 480) d = 8.6 - 3.1 * (t - 240) / 240;
  else if (t <= 960) d = 5.5;
  else if (t <= 1140) d = 5.5 + 1.8 * (t - 960) / 180;
  else d = 7.3;
  if (ev.defer != null && t > ev.defer) {
    if (t < 400) d -= 0.6 * Math.min(1, (t - ev.defer) / 15);
    else if (t < 520) d += 0.5 * Math.min(1, (t - 400) / 15);
  }
  return d;
}
const w = (h, up) => (up ? 0.186 : 0.142) * Math.min(1, h / 90);
export const demandHi = (s, t, now, ev) => demandAt(s, t, ev) + w(Math.max(0, t - now), 1);
export const demandLo = (s, t, now, ev) => demandAt(s, t, ev) - w(Math.max(0, t - now), 0);
export function units(s, t, ev = s.ev) {
  const off = ev.ch3off != null && t >= ev.ch3off && (ev.ch3fix == null || t < ev.ch3fix);
  const c3 = off ? 0 : ev.ch3fix != null && t >= ev.ch3fix ? CH_OK : 2.3;
  return { 'CH-01': CH_OK, 'CH-02': CH_OK, 'CH-03': c3, 'CH-04': CH_OK, 'CH-05': ev.ch5 != null && t >= ev.ch5 ? 1.6 : 0 };
}
export function capAt(s, t, ev = s.ev) {
  const u = Object.values(units(s, t, ev)), sum = u.reduce((a, b) => a + b, 0);
  return +(sum - Math.max(...u) + (ev.reset != null && t >= ev.reset ? 0.2 : 0)).toFixed(2);
}
export const totalCap = (s, t, ev = s.ev) => Object.values(units(s, t, ev)).reduce((a, b) => a + b, 0);
export function outlook(s, ev = s.ev) {
  const n = s.now, first = f => { for (let t = n; t <= n + 360; t++) if (f(s, t, n, ev) > capAt(s, t, ev) + 1e-6) return t - n; return null; };
  let peak = 0, at = n, minGap = 9, lost = 0;
  for (let t = n; t <= n + 360; t++) { const d = demandAt(s, t, ev); if (d > peak) { peak = d; at = t; } const g = capAt(s, t, ev) - d; if (g < minGap) minGap = g; if (g < -1e-6) lost++; }
  return { early: first(demandHi), mid: first((s, t, n, ev) => demandAt(s, t, ev)), late: first(demandLo), peak, at, minGap, lost };
}
// Customer's Hall D schedule: steady this afternoon, evening batch from 17:20
export function schedD(t) {
  if (t <= 0) return 2.6 + 0.5 * Math.min(1, Math.max(0, (t + 240) / 240));
  if (t <= 180) return 3.1;
  if (t <= 270) return 3.1 + 1.2 * (t - 180) / 90;
  return t <= 510 ? 4.3 : 3.1;
}
/* What each condition takes from the N+1 margin, all measured at the same moment: the forecast peak */
export function effects(s) {
  const o = outlook(s), T = o.at, u = units(s, T), margin = capAt(s, T) - demandAt(s, T), reset = s.ev.reset != null && T >= s.ev.reset ? 0.2 : 0;
  const L = [{ id: 'halld', v: Math.max(0, demandAt(s, T) - 4.3 - schedD(T)) }, { id: 'ch05', v: 1.6 - u['CH-05'] }, { id: 'ch03', v: 2.9 - u['CH-03'] }].filter(x => x.v > 0.04);
  return { T, margin, reset, plan: margin - reset + L.reduce((a, x) => a + x.v, 0), L: L.map(x => ({ ...x, alone: margin + x.v })) };
}
export const noise = (k, a) => rnd(k) * a;
export const measured = (s, t) => demandAt(s, t) + (t === s.now ? 0 : noise('d' + Math.round(t), 0.035));

/* ---------- PUE: boundary is Halls A-C, 4.0 MW IT ---------- */
export const PUE_ITEMS = [
  { k: 'chillers', name: 'Chillers', exp: 650, act: 720, note: 'CH-03 draws more power per ton than its peers', kind: 'Measured', eq: 'CH-03' },
  { k: 'fans', name: 'CRAH fans', exp: 300, act: 530, note: 'Fans running faster since supply water warmed', kind: 'Suspected link to CH-03', eq: 'CRAH-B3' },
  { k: 'ups', name: 'UPS and distribution losses', exp: 250, act: 340, note: 'UPS-B1 and B2 left in double conversion after Aug 12 battery work', kind: 'Measured', eq: 'UPS-B1' },
  { k: 'pumps', name: 'Chilled- and condenser-water pumps', exp: 200, act: 330, note: 'More flow needed at a lower temperature difference', kind: 'Suspected link to CH-03', eq: 'CHWP-02' },
  { k: 'towers', name: 'Cooling tower fans', exp: 80, act: 160, note: 'Extra tower staging for CH-03 heat rejection', kind: 'Suspected link to CH-03', eq: 'CT-02' },
  { k: 'aux', name: 'Lighting and auxiliaries', exp: 120, act: 120, note: 'No change', kind: 'Measured' },
  { k: 'un', name: 'Unmetered balance', exp: 0, act: 200, note: 'Not attributable with the current submetering', kind: 'Unexplained' },
];
export function pueItems(s) {
  const f = s.ev.ch3fix != null && s.now >= s.ev.ch3fix, u = s.ev.eco != null && s.now >= s.ev.eco;
  return PUE_ITEMS.map(i => {
    let act = i.act;
    if (f) act -= { chillers: 70, fans: 180, pumps: 100, towers: 60 }[i.k] || 0;
    if (u && i.k === 'ups') act -= 90;
    return { ...i, act };
  });
}
export const pueNow = s => (4000 + pueItems(s).reduce((a, i) => a + i.act, 0)) / 4000;
export const PUE_EXP = 1.40;
// d = days from now; negative is history
export function pueDay(d) {
  let v = 1.405 + noise('p' + Math.round(d * 4), 0.008);
  if (d > -12) v += 0.1725 * Math.pow((d + 12) / 12, 1.2);
  if (d > -6) v += 0.0225;
  return v;
}
export const pueExpDay = d => 1.40 + (d < -0.2 ? noise('e' + Math.round(d * 2), 0.006) : 0);

/* ---------- Telemetry ---------- */
const DRIFT = {
  'CH-03': { eff: [0.58, 0.86], appr: [3.4, 9.2], chws: [44.2, 46.4], cap: [2.9, 2.3], days: 12 },
  'CHWP-02': { vib: [2.1, 4.6], brg: [131, 148], amps: [71, 76], days: 9 },
};
export const HEALED = { 'CH-03': { eff: 0.58, appr: 3.5, chws: 44.3, cap: 2.9 }, 'CHWP-02': { vib: 1.9, brg: 132, amps: 71 }, 'UPS-B1': { eta: 98.6 }, 'UPS-B2': { eta: 98.5 } };
export const healed = (s, id) => s.fix[id] != null && s.now >= s.fix[id];
const P = (k, name, unit, v, o = {}) => ({ k, name, unit, v, dp: 1, src: 'BMS', q: 'Good', lo: null, hi: null, ...o });
export function points(id, s) {
  const e = EQ[id], j = k => noise(id + k, 1), D = demandAt(s, s.now), fx = healed(s, id), H = HEALED[id] || {};
  const dr = (k, base) => fx && H[k] != null ? H[k] : DRIFT[id]?.[k] ? DRIFT[id][k][1] : base;
  const none = (k, name, unit, why) => P(k, name, unit, null, { q: 'No data', why });
  if (e.type === 'chiller') {
    const u = units(s, s.now), off = u[id] === 0;
    if (off) return [none('load', 'Cooling load', 'MW', 'Unit out of service'), none('eff', 'Efficiency', 'kW/ton', 'Unit out of service'), P('cap', 'Available capacity', 'MW', 0, { src: 'Derived' }), none('appr', 'Condenser approach', '°F', 'Unit out of service'), none('chws', 'Supply water temperature', '°F', 'Unit out of service')];
    const base = { 'CH-01': 2.05, 'CH-02': 2.05, 'CH-03': fx ? 2.05 : 1.6, 'CH-04': 2.0, 'CH-05': 1.0 };
    const sum = Object.keys(u).filter(k => u[k] > 0).reduce((a, k) => a + base[k], 0), load = base[id] * D / sum;
    const eff = dr('eff', { 'CH-01': 0.56, 'CH-02': 0.57, 'CH-04': 0.59, 'CH-05': 0.98 }[id]);
    return [
      P('load', 'Cooling load', 'MW', load, { dp: 2, hi: u[id] }),
      P('eff', 'Efficiency', 'kW/ton', eff, { dp: 2, hi: id === 'CH-05' ? 1.2 : 0.70, src: 'Derived from power and flow' }),
      P('kw', 'Compressor power', 'kW', load / 3.517 * 1000 * eff, { dp: 0, hi: 520 }),
      P('cap', 'Available capacity', 'MW', u[id], { dp: 1, lo: 2.5, src: 'Estimated from performance' }),
      P('appr', 'Condenser approach', '°F', dr('appr', { 'CH-01': 3.1, 'CH-02': 3.3, 'CH-04': 3.6 }[id] ?? 5), { hi: 12, warn: 6 }),
      P('chws', 'Supply water temperature', '°F', dr('chws', 44.1 + j('w') * 0.2), { lo: 42, hi: 46 }),
      P('chwr', 'Return water temperature', '°F', 54.3 + j('r') * 0.3, { lo: 50, hi: 60 }),
      P('ecw', 'Entering condenser water', '°F', 80.4 + j('e') * 0.2, { lo: 65, hi: 85 }),
    ];
  }
  if (e.type === 'chwp' || e.type === 'cwp') {
    const c = e.type === 'chwp';
    if (e.run === 'Standby') return [P('flow', 'Flow', 'gpm', 0, { dp: 0 }), P('spd', 'Drive speed', '%', 0, { dp: 0 }), none('vib', 'Vibration, drive end', 'mm/s', 'Unit on standby')];
    const part = id === 'CHWP-03';
    return [
      P('flow', 'Flow', 'gpm', (c ? 1750 : 2200) * D / 7.7 + j('f') * 15, { dp: 0, lo: c ? 900 : 1200, hi: c ? 2400 : 2900 }),
      P('dp', 'Differential pressure', 'psi', (c ? 31 : 24) + j('p') * 0.8, { lo: c ? 24 : 18, hi: c ? 38 : 30 }),
      P('spd', 'Drive speed', '%', (c ? 82 : 78) + j('s') * 2, { dp: 0, lo: 30, hi: 95 }),
      part ? none('amps', 'Motor current', 'A', 'Not wired to the BMS') : P('amps', 'Motor current', 'A', dr('amps', (c ? 71 : 58) + j('a')), { dp: 0, hi: c ? 88 : 72 }),
      part ? P('vib', 'Vibration, drive end', 'mm/s', 2.2, { q: 'Stale', src: 'Handheld, Aug 11', hi: 7.1, warn: 4.5 }) : P('vib', 'Vibration, drive end', 'mm/s', dr('vib', 1.9 + j('v') * 0.4), { hi: 7.1, warn: 4.5, src: 'Wireless sensor via DCIM' }),
      part ? none('brg', 'Bearing temperature', '°F', 'Not wired to the BMS') : P('brg', 'Bearing temperature', '°F', dr('brg', 130 + j('b') * 3), { dp: 0, hi: 180, src: 'Wireless sensor via DCIM' }),
    ];
  }
  if (e.type === 'tower') {
    if (id === 'CT-04') return [P('lwt', 'Leaving water temperature', '°F', 80.9, { q: 'Manual', src: 'Round, 08:40', hi: 85 }), none('spd', 'Fan speed', '%', 'No BMS connection'), P('lvl', 'Basin level', '%', 74, { dp: 0, q: 'Manual', src: 'Round, 08:40', lo: 60, hi: 90 })];
    return [P('lwt', 'Leaving water temperature', '°F', 80.4 + j('l') * 0.3, { hi: 85 }), P('spd', 'Fan speed', '%', 81 + j('s') * 3, { dp: 0, hi: 100 }), P('lvl', 'Basin level', '%', 76 + j('b') * 4, { dp: 0, lo: 60, hi: 90 }), P('ah', 'Hours since gearbox service', 'h', id === 'CT-02' ? 1890 : 700 + j('h') * 200, { dp: 0, hi: 2000, src: 'CMMS' })];
  }
  if (e.type === 'crah') {
    const h = e.hall, hot = healed(s, 'CH-03') ? 0 : 1;
    return [P('sat', 'Supply air temperature', '°F', { A: 66.2, B: 67.9, C: 66.9 }[h] + j('s') * 0.4 - (1 - hot) * 0.7, { lo: 62, hi: 72 }), P('rat', 'Return air temperature', '°F', 88 + j('r') * 1.5, { hi: 98 }), P('spd', 'Fan speed', '%', { A: 76, B: 84, C: 79 }[h] + j('f') * 2 - (1 - hot) * 9, { dp: 0, hi: 90 }), P('vlv', 'Chilled-water valve', '%', { A: 66, B: 78, C: 70 }[h] + j('v') * 3, { dp: 0, hi: 90 })];
  }
  if (e.type === 'rdhx') return [P('oat', 'Leaving air temperature', '°F', 73.4 + j('o') * 0.5, { hi: 80 }), id === 'RDHX-C2' ? none('flow', 'Water flow', 'gpm', 'Flow meter not connected') : P('flow', 'Water flow', 'gpm', 38, { dp: 0, lo: 28 }), P('kw', 'Heat removed', 'kW', id === 'RDHX-C2' ? null : 96, { dp: 0, q: id === 'RDHX-C2' ? 'No data' : 'Good', why: 'Needs flow reading' })];
  if (e.type === 'cdu') {
    const hd = hallD(s);
    return [P('kw', 'Heat removed', 'kW', hd / 4 * 1000 + j('k') * 12, { dp: 0, hi: 1500 }), P('sup', 'Coolant supply temperature', '°F', 86.5 + j('s') * 0.5, { lo: 80, hi: 95, src: 'DCIM' }), P('flow', 'Coolant flow', 'L/min', 1180 * hd / 3.4 + j('f') * 20, { dp: 0, hi: 1900, src: 'DCIM' }), P('dp', 'Filter differential pressure', 'psi', id === 'CDU-D3' ? 5.6 : 3.1 + j('p') * 0.4, { hi: 8, src: 'DCIM' })];
  }
  if (e.type === 'ups') return [P('load', 'Load', 'kW', 650 + j('l') * 10, { dp: 0, hi: 1000 }), P('eta', 'Efficiency', '%', dr('eta', id === 'UPS-B1' ? 92.1 : 92.3), { lo: 95 }), P('bat', 'Battery temperature', '°F', 76 + j('b'), { hi: 86 })];
  const st = id === 'CRAC-E2';
  return [P('sat', 'Supply air temperature', '°F', 61.8 + j('s'), { q: st ? 'Stale' : 'Good', src: st ? 'BMS, last update 06:10' : 'BMS', lo: 55, hi: 68 }), P('room', 'Room temperature', '°F', 74.1, { q: st ? 'Stale' : 'Good', src: st ? 'BMS, last update 06:10' : 'BMS', hi: 80 })];
}
export const point = (id, k, s) => points(id, s).find(p => p.k === k);
export const fmt = (p, v = p.v) => v == null ? '–' : v.toLocaleString('en-US', { minimumFractionDigits: p.dp, maximumFractionDigits: p.dp });
export function pstate(p) {
  if (p.v == null) return 'none';
  if (p.hi != null && p.v > p.hi * 1.0001 || p.lo != null && p.v < p.lo) return 'out';
  return p.warn != null && p.v >= p.warn ? 'watch' : 'ok';
}
// x in days relative to now
export function trend(id, k, s, days, n = 84) {
  const p = point(id, k, s); if (!p || p.v == null || p.q !== 'Good') return null;
  const D = DRIFT[id]?.[k], span = DRIFT[id]?.days, fixAgo = s.fix[id] != null ? (s.now - s.fix[id]) / 1440 : null, amp = Math.abs(p.v) * (D ? 0.012 : 0.02) || 0.01, out = [];
  const stepUps = EQ[id].type === 'ups' && k === 'eta';
  for (let i = 0; i <= n; i++) {
    const x = -days + days * i / n, abs = x + s.now / 1440, r = noise(id + k + Math.round(abs * 96), amp);
    let v = p.v;
    if (D && !(fixAgo != null && x >= -fixAgo)) v = D[0] + (D[1] - D[0]) * Math.pow(clamp((abs + span) / span, 0, 1.05), 1.3);
    else if (stepUps && !(fixAgo != null && x >= -fixAgo)) v = abs < -6 ? 98.5 : 92.2;
    else if (!D && !stepUps && ['load', 'kw', 'flow', 'spd'].includes(k)) v = p.v * (1 + 0.05 * Math.sin(abs * 2 * Math.PI + 0.4) - 0.05 * Math.sin(s.now / 1440 * 2 * Math.PI + 0.4));
    out.push([x, i === n ? p.v : v + (stepUps ? r * 0.1 : r)]);
  }
  return out;
}
export const hallD = s => { const d = demandAt(s, s.now) - 4.3; return Math.max(1.2, d); };

/* ---------- Dynamic equipment view ---------- */
export function eqView(id, s) {
  const e = { ...EQ[id] }, open = s.recs.filter(r => r.eq.includes(id) && r.stage < 7);
  if (healed(s, id)) { e.health = 'Healthy'; e.maint = open.some(r => r.stage === 6) ? 'Repair awaiting verification' : 'Up to date'; }
  else if (s.obs.some(o => o.eq === id && o.sev !== 'Minor' && !o.closed) && e.health !== 'Degraded') e.health = 'Degraded';
  if (id === 'CH-03' && units(s, s.now)[id] === 0) { e.run = 'Out of service'; e.health = 'In maintenance'; e.maint = 'Service in progress'; }
  if (id === 'CH-05' && units(s, s.now)[id] > 0) { e.run = 'Running'; e.health = 'Healthy'; e.maint = 'Up to date'; }
  if (id === 'CHWP-02' && open.some(r => r.stage === 5)) { e.run = 'Out of service'; e.health = 'In maintenance'; e.maint = 'Service in progress'; }
  if (id === 'CHWP-04' && s.recs.some(r => r.eq.includes('CHWP-02') && r.stage === 5)) e.run = 'Running';
  if (id === 'CRAH-C2' && s.recs.find(r => r.id === 'INV-1036')?.stage === 7) e.maint = 'Up to date';
  const sr = open.find(r => r.stage === 4); if (sr && !healed(s, id)) e.maint = 'Service scheduled ' + stamp(sr.eta, s.now);
  e.open = open; e.alarms = id === 'UPS-B1' && !healed(s, id) ? 0 : e.alarms;
  return e;
}
export const DOCS = {
  chiller: ['MOP-CH-011 Chiller isolation and restart', 'Operation and maintenance manual', 'As-built P&ID, chilled-water plant'],
  tower: ['SOP-CT-004 Tower cell isolation', 'Water treatment log', 'As-built P&ID, condenser water'],
  chwp: ['MOP-PMP-006 Pump swap to standby', 'Pump curve and data sheet', 'Alignment record'],
  cwp: ['MOP-PMP-006 Pump swap to standby', 'Pump curve and data sheet'],
  crah: ['SOP-AHU-002 CRAH filter and valve check', 'Unit data sheet'], crac: ['SOP-AHU-005 DX unit check', 'Unit data sheet'],
  rdhx: ['SOP-LIQ-003 Rear-door isolation', 'Unit data sheet'], cdu: ['MOP-LIQ-008 CDU filter change', 'Coolant quality specification'],
  ups: ['EOP-UPS-001 Transfer to bypass', 'SOP-UPS-007 Return to eco mode after battery work'],
};
export const HIST = {
  'CH-03': [['Mar 12, 2026', 'Oil and refrigerant analysis, normal', 'Corvane Commercial Service'], ['Jul 22, 2025', 'Condenser tubes brushed, approach back to 3.2 °F', 'Corvane Commercial Service']],
  'CHWP-02': [['Feb 3, 2026', 'Coupling inspected and bearings greased', 'In-house facilities team'], ['Sep 18, 2024', 'Drive-end bearing replaced', 'Tallow Creek Mechanical']],
  'CT-01': [['Aug 14, 2026', 'Fill cleaned, approach improved 1.3 °F, verified', 'Tallow Creek Mechanical']],
  'UPS-B1': [['Aug 12, 2026', 'Battery string 2 replaced', 'In-house facilities team']], 'UPS-B2': [['Aug 12, 2026', 'Battery string test passed', 'In-house facilities team']],
};
export const hist = id => HIST[id] || [['Apr 2026', 'Semiannual preventive maintenance, no findings', EQ[id].mfr === 'Corvane' ? 'Corvane Commercial Service' : 'In-house facilities team']];
