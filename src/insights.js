import { demandAt, demandHi, demandLo, capAt, measured, outlook, pueDay, pueExpDay, pueNow, trend, point, fmt, hallD, schedD, effects, healed, clock, units, noise } from './model.js';
import { status, openRec, rec, riskOpen, riskClosing, closure } from './store.js';

const rng = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + (b - a) * i / n);
export const evFor = (s, sel) => {
  const e = { ...s.ev }, n = s.now;
  if (sel.includes('defer') && e.defer == null) e.defer = n + 20;
  if (sel.includes('reset') && e.reset == null) e.reset = n + 10;
  if (sel.includes('ch5') && e.ch5 == null) e.ch5 = Math.max(160, n + 60);
  if (sel.includes('clean') && e.ch3fix == null) { e.ch3off = n + 30; e.ch3fix = n + 390; }
  return e;
};
export function capSeries(s, sel = [], h = 240, back = 180) {
  const n = s.now, ev = evFor(s, sel), pts = (a, b, f, st = 5) => { const o = []; for (let t = a; t <= b; t += st) o.push([t, f(t)]); return o; };
  return {
    hist: pts(n - back, n, t => measured(s, t)), base: pts(n, n + h, t => demandAt(s, t)), alt: pts(n, n + h, t => demandAt(s, t, ev)),
    band: pts(n, n + h, t => t).map(([t]) => [t, demandLo(s, t, n, ev), demandHi(s, t, n, ev)]),
    capBase: pts(n - back, n + h, t => capAt(s, t)), capAlt: pts(n, n + h, t => capAt(s, t, ev)), ev, out: outlook(s, ev),
  };
}
const drift = (now, end, spread) => ({ base: rng(0, 14, 28).map(x => [x, now + (end - now) * x / 14]), band: rng(0, 14, 28).map(x => [x, now + (end - now) * x / 14 - spread * x / 14, now + (end - now) * x / 14 + spread * x / 14]) });
const ease = (from, to, at) => rng(0, 14, 56).map(x => [x, x < at ? from : to + (from - to) * Math.max(0, 1 - (x - at) * 2)]);
const V = (s, id, k) => { const p = point(id, k, s); return p?.v == null ? 'no data' : fmt(p) + ' ' + p.unit; };
const M = 'Measured', FC = 'Forecast', S = 'Suspected', C = 'Confirmed';

export function insights(s) {
  const st = status(s), o = st.o, plan = s.plans.capacity, c3 = healed(s, 'CH-03'), pmp = healed(s, 'CHWP-02'), ups = healed(s, 'UPS-B1'), pue = pueNow(s), ch5 = units(s, s.now)['CH-05'] > 0, lin = c3 ? 0 : 410;
  const win = o.early != null && o.late != null ? `${o.early} to ${o.late} min` : o.mid != null ? `about ${o.mid} min` : null;
  const L = [];
  const capOpen = riskOpen(s), closing = riskClosing(s), cl = closing ? closure(s) : [], clN = cl.filter(x => x.ok).length;
  L.push({
    id: 'capacity', cat: 'Cooling capacity', sev: st.over ? 'crit' : capOpen ? 'high' : closing ? 'med' : 'ok', live: capOpen, done: !capOpen && !closing, ai: 1, eq: ['CH-03', 'CDU-D1', 'CDU-D2', 'CDU-D3', 'CDU-D4'], systems: ['Chilled-water plant', 'Hall D'], conf: 'Medium to high',
    title: st.over ? 'Cooling demand is above the N+1 reserve limit' : capOpen ? 'Cooling reserve forecast to fall below N+1' : 'Cooling reserve forecast to hold through the evening',
    when: st.over ? 'Now' : win ? 'In ' + win : 'No constraint in the next 6 hours', slot: st.over ? [2, 2] : capOpen ? [2, 3] : [1, 1],
    sum: st.over ? `Demand is ${st.dem.toFixed(2)} MW against ${st.cap.toFixed(2)} MW available with N+1 held. All halls are still being cooled, but losing one large chiller would now leave a shortfall.` : capOpen ? `Demand is forecast to reach ${o.peak.toFixed(1)} MW near ${clock(o.at)}. The plant can supply ${st.cap.toFixed(1)} MW with N+1 held. The limit is expected in ${win}.` : `Peak demand is forecast at ${o.peak.toFixed(1)} MW against at least ${st.cap.toFixed(1)} MW available with N+1 held.`,
    why: 'Past this point the plant still cools every hall, but it cannot lose a large chiller without a shortfall. That breaches the site’s redundancy requirement.',
    next: capOpen ? (plan ? { submitted: 'Approve or decline the submitted plan', approved: 'Carry out the plan under site procedure, then record it', done: 'Check the measured response' }[plan.stage] || 'Compare response options' : 'Compare response options and submit a plan') : 'Keep watching the forecast',
    evidence: [
      { l: 'Cooling demand now', v: st.dem.toFixed(1) + ' MW', src: 'BMS flow and temperature meters', k: M },
      { l: 'Peak demand, next 6 hours', v: `${o.peak.toFixed(1)} MW near ${clock(o.at)}`, src: 'iChill forecast from Hall D ramp and weather', k: FC },
      { l: 'Capacity with N+1 held', v: st.cap.toFixed(1) + ' MW', src: 'Sum of running chillers less the largest', k: M },
      { l: 'CH-03 available capacity', v: V(s, 'CH-03', 'cap') + ' of 2.9 MW', src: 'Estimated from performance', k: 'Estimated' },
      { l: 'Hall D heat load', v: hallD(s).toFixed(1) + ' MW, ' + schedD(s.now).toFixed(1) + ' MW scheduled', src: 'CDU meters and customer schedule', k: M },
    ],
    factors: [['Hall D ramp', 'Liquid-cooled load is climbing faster than the customer schedule.', M], ['CH-03 derate', c3 ? 'Restored after tube cleaning.' : 'About 0.6 MW lower than rated. Without it, the limit would be 8.7 MW.', M], ['CH-05 unavailable', ch5 ? 'Returned to service.' : 'Annual maintenance has run past its planned finish.', C]],
    verify: ['Confirm the chilled-water flow meter against pump curves', 'Take a manual condenser approach reading on CH-03', 'Confirm CH-05 return time with the provider on site'], veq: 'CH-03',
    unc: ['Hall D load depends on the customer’s job schedule, which can change without notice.', 'CH-03 capacity is estimated from performance, not tested at full load. Allow ±0.1 MW.'],
    opts: [
      { id: 'defer', name: 'Ask the Hall D customer to delay the next compute batch to 21:00', eff: 'Lowers demand by about 0.6 MW', lead: 'About 20 min, needs customer agreement', risk: 'Depends on a third party. Demand returns after 21:00, when the plant has margin.', via: 'ops' },
      { id: 'reset', name: 'Raise the chilled-water supply setpoint by 2 °F', eff: 'Adds about 0.2 MW of capacity', lead: 'About 10 min in the BMS', risk: 'Hall B supply air is already near its upper range. Watch rack inlets.', via: 'ops' },
      { id: 'ch5', name: 'Bring CH-05 back from maintenance', eff: 'Adds 1.6 MW', lead: ch5 ? 'Done' : 'Expected near 17:00', risk: 'Will not arrive before the limit. Do not shorten maintenance steps to gain time.', via: 'rec', rec: 'INV-1040', off: ch5 },
      { id: 'clean', name: 'Take CH-03 offline now and clean its tubes', eff: 'Restores 0.6 MW after about 6 hours', lead: '30 min to isolate, 6 h to clean', risk: 'Removes 2.3 MW while demand is climbing.', via: 'svc', eq: 'CH-03', off: c3 },
    ], sim: 'cap',
  });
  L.push({
    ai: 1, id: 'pue', cat: 'Energy efficiency', sev: pue > 1.52 ? 'med' : pue > 1.46 ? 'low' : 'ok', done: c3 && ups, eq: ['CH-03', 'UPS-B1', 'UPS-B2', 'CRAH-B3'], systems: ['Chilled-water plant', 'Air-cooled halls', 'Hall B power'], conf: 'Medium',
    title: `PUE is ${pue.toFixed(2)} against an expected 1.40`, when: 'Building since Aug 6', slot: [0, 1],
    sum: `Halls A to C use about ${Math.round((pue - 1.4) * 4000)} kW more than expected at a steady 4.0 MW of IT load. ${c3 ? 'CH-03 has been repaired. The remainder sits with UPS mode, unmetered load and smaller items.' : 'CH-03 is measurably inefficient, but its own extra power is only about 70 kW of that.'}`,
    why: 'There is no thermal event, and SLAs are being met. The cost is energy, plus fans and pumps working closer to their limits.',
    next: 'Review the breakdown, then deal with CH-03 and the UPS mode separately',
    evidence: [{ l: 'PUE, Halls A to C', v: pue.toFixed(2), src: 'Utility and PDU meters', k: M }, { l: 'Expected at this load and weather', v: '1.40', src: 'Site baseline model', k: 'Modeled' }, { l: 'IT load', v: '4.0 MW, within 2% for 14 days', src: 'PDU meters', k: M }, { l: 'CH-03 efficiency', v: V(s, 'CH-03', 'eff'), src: 'Derived from power and flow', k: 'Estimated' }, { l: 'UPS-B1 efficiency', v: V(s, 'UPS-B1', 'eta'), src: 'UPS meter via BMS', k: M }],
    factors: [['CH-03 direct power', c3 ? 'Resolved.' : 'About 70 kW after sharing plant energy with Hall D.', M], ['Fans, pumps and towers working harder', c3 ? 'Mostly recovered since the repair.' : 'About 440 kW. The timing matches CH-03’s warmer supply water, but the link is not proven.', S], ['UPS-B1 and B2 mode', ups ? 'Eco mode restored.' : 'About 90 kW since Aug 12.', M], ['Unmetered balance', 'About 200 kW cannot be placed with current submetering.', 'Unexplained']],
    verify: ['Confirm UPS operating mode on the front panel', 'Check CRAH-B3 filter differential pressure'], veq: 'UPS-B1',
    unc: ['Repairing CH-03 may not return every fan and pump saving. The projection assumes about 80%.', 'Around 200 kW has no identified cause.'],
    opts: [{ id: 'clean', name: 'Clean CH-03 condenser tubes', eff: `About ${lin || 0} kW lower, PUE down 0.10`, lead: 'Schedule when the plant can hold N+1 without CH-03', risk: 'Needs a 6-hour outage of CH-03', via: 'svc', eq: 'CH-03', off: c3 }, { id: 'eco', name: 'Restore UPS-B1 and B2 to eco mode', eff: 'About 90 kW lower, PUE down 0.02', lead: '45 min under SOP-UPS-007', risk: 'Uptime comes first: confirm battery health before the change', via: 'svc', eq: 'UPS-B1', off: ups }],
    sim: { unit: 'PUE', dp: 2, thr: [{ y: 1.4, label: 'Expected 1.40' }], hist: rng(-14, 0, 56).map(x => [x, x === 0 ? pue : pueDay(x + s.now / 1440)]), ...drift(pue, pue + (c3 ? 0 : 0.03), 0.03), alt: sel => ease(pue, pue - (sel.includes('clean') && !c3 ? 0.1025 : 0) - (sel.includes('eco') && !ups ? 0.0225 : 0), 1) },
  });
  L.push({
    ai: 1, id: 'ch03', cat: 'Equipment degradation', sev: c3 ? 'ok' : 'high', done: c3, eq: ['CH-03'], systems: ['Chilled-water plant'], conf: 'High that it is degraded, medium on cause',
    title: c3 ? 'CH-03 performance is back in line with peers' : 'CH-03 is losing efficiency and capacity', when: c3 ? 'Repaired' : 'Alarm limit in 6 to 11 days', slot: [0, 5],
    sum: c3 ? `Condenser approach is ${V(s, 'CH-03', 'appr')} and efficiency is ${V(s, 'CH-03', 'eff')}.` : 'It uses about 50% more power per ton than CH-01 and CH-02, which are the same model at a similar load. Available capacity has dropped from 2.9 to about 2.3 MW.',
    why: 'This one chiller lowers the site’s N+1 limit from 8.7 to 8.1 MW. That is why today’s demand is a problem.',
    next: c3 ? 'Keep on the watch list for 14 days' : 'Get a manual approach reading, then plan service',
    evidence: [{ l: 'Condenser approach', v: V(s, 'CH-03', 'appr'), src: 'BMS, peers 3.1 to 3.6 °F', k: M }, { l: 'Efficiency', v: V(s, 'CH-03', 'eff'), src: 'Derived, peers 0.56 to 0.59 kW/ton', k: 'Estimated' }, { l: 'Supply water temperature', v: V(s, 'CH-03', 'chws'), src: 'BMS, limit 46 °F', k: M }, { l: 'Entering condenser water', v: V(s, 'CH-03', 'ecw'), src: 'BMS, same as peers', k: M }, { l: 'Last tube cleaning', v: 'Jul 22, 2025', src: 'CMMS', k: C }],
    factors: [['Condenser tube fouling', 'Fits a rising approach with normal entering water. The last cleaning was 13 months ago.', c3 ? C : S], ['Non-condensable gas in the refrigerant', 'Can look similar. The March analysis was normal.', c3 ? 'Ruled out' : S], ['Sensor drift', 'Unlikely, since power and capacity have moved too.', c3 ? 'Ruled out' : S]],
    verify: ['Take a manual condenser approach reading', 'Check condenser strainer differential pressure', 'Check purge unit run hours'], veq: 'CH-03',
    unc: ['Tubes have not been inspected, so fouling remains a suspected cause.', 'The time to alarm assumes the trend keeps its current slope.'],
    opts: [{ id: 'clean', name: 'Brush condenser tubes', eff: 'Approach back to about 3.5 °F, capacity to 2.9 MW', lead: '6 h with CH-03 offline', risk: 'N+1 falls to 5.8 MW during the work, so it suits overnight demand', via: 'svc', eq: 'CH-03', off: c3 }],
    sim: { unit: '°F', name: 'Condenser approach', dp: 1, thr: [{ y: 12, label: 'High approach alarm 12 °F' }], hist: trend('CH-03', 'appr', s, 14) || [], ...drift(point('CH-03', 'appr', s).v ?? 9.2, c3 ? 3.7 : 14, c3 ? 0.3 : 1.7), alt: sel => sel.includes('clean') && !c3 ? ease(9.2, 3.5, 0.6) : ease(3.5, 3.5, 1) },
  });
  const pr = openRec(s, 'CHWP-02'), ob = s.obs.find(x => x.eq === 'CHWP-02');
  L.push({
    ai: 1, id: 'pump', cat: 'Equipment degradation', sev: pmp ? 'ok' : ob ? 'med' : 'low', done: pmp, eq: ['CHWP-02'], systems: ['Chilled-water distribution'], conf: ob ? 'Medium' : 'Low until checked in person',
    title: pmp ? 'CHWP-02 vibration is back to normal' : 'CHWP-02 vibration is rising with no BMS alarm', when: pmp ? 'Repaired' : 'Alert limit in 8 to 16 days', slot: [0, 5],
    sum: pmp ? `Drive-end vibration is ${V(s, 'CHWP-02', 'vib')} after the repair.` : `Drive-end vibration has gone from 2.1 to 4.6 mm/s in 9 days. The site alert limit is 7.1 mm/s. ${ob ? 'A technician has reported ' + ob.type.toLowerCase() + ' at the pump.' : 'Nobody has checked the pump in person since the night shift noted a rougher sound.'}`,
    why: 'CHWP-04 is on standby, so cooling is not at risk today. A bearing failure would use up the pump reserve.',
    next: pmp ? 'Verify the repair' : pr ? 'Continue the open investigation' : 'Send a technician to listen, feel and take a handheld reading',
    evidence: [{ l: 'Vibration, drive end', v: V(s, 'CHWP-02', 'vib'), src: 'Wireless sensor via DCIM, not wired to BMS alarms', k: M }, { l: 'Bearing temperature', v: V(s, 'CHWP-02', 'brg'), src: 'Up 17 °F in 9 days, limit 180 °F', k: M }, { l: 'Flow', v: V(s, 'CHWP-02', 'flow'), src: 'BMS, normal', k: M }, ...(ob ? [{ l: 'Technician observation', v: `${ob.type}, ${ob.sev.toLowerCase()}`, src: ob.note || 'Round', k: C }] : [])],
    factors: [['Bearing wear', 'Vibration and bearing temperature are rising together.', pmp ? C : S], ['Coupling misalignment', 'Possible. The coupling was last inspected in February.', S]],
    verify: ['Take a handheld vibration reading and listen at the drive end', 'Check bearing temperature with an infrared thermometer', 'Inspect the coupling'], veq: 'CHWP-02',
    unc: ['One wireless sensor supports this. A loose sensor mount could also raise the reading.', 'Failure timing from vibration alone is a wide estimate.'],
    opts: [{ id: 'fix', name: 'Swap to CHWP-04 and replace the drive-end bearing', eff: 'Vibration back near 2 mm/s', lead: 'About 45 min of work after the pump swap', risk: 'No standby pump while CHWP-02 is out', via: 'svc', eq: 'CHWP-02', off: pmp }],
    sim: { unit: 'mm/s', name: 'Drive-end vibration', dp: 1, thr: [{ y: 7.1, label: 'Site alert limit 7.1 mm/s' }], hist: trend('CHWP-02', 'vib', s, 14) || [], ...drift(point('CHWP-02', 'vib', s).v ?? 4.6, pmp ? 2 : 7.6, pmp ? 0.2 : 1.2), alt: sel => sel.includes('fix') && !pmp ? ease(4.6, 1.9, 1) : ease(1.9, 1.9, 1) },
  });
  const hd = hallD(s), sc = schedD(s.now), fx = effects(s), eff = id => fx.L.find(x => x.id === id), pkOver = eff('halld')?.v || 0;
  L.push({
    ai: 1, id: 'halld', cat: 'Cooling demand change', sev: 'med', done: s.now > 420 || hd - sc < 0.04 && pkOver < 0.04, eq: ['CDU-D1', 'CDU-D2', 'CDU-D3', 'CDU-D4'], systems: ['Hall D'], conf: 'High',
    title: s.now > 420 ? 'Hall D load has come back down' : 'Hall D load is running above the customer schedule', when: 'Since 13:05', slot: [1, 3],
    sum: `Hall D is rejecting ${hd.toFixed(1)} MW. The customer schedule shows ${sc.toFixed(1)} MW for this hour.`, why: 'Hall D drives the site’s demand peak today. Its CDUs have room, but the central plant has little.',
    next: 'Contact the customer about the remaining batch schedule',
    evidence: [{ l: 'Hall D heat load', v: hd.toFixed(1) + ' MW', src: 'CDU meters via DCIM', k: M }, { l: 'Scheduled load', v: sc.toFixed(1) + ' MW', src: 'Customer schedule, Aug 17', k: 'Reported' }, { l: 'CDU capacity with N+1 held', v: '4.5 MW', src: 'Three of four CDUs', k: M }],
    factors: [['Batch started early', 'The ramp shape matches the evening job, about 3 hours ahead of schedule.', S], ['CDU control', 'Coolant supply temperature is steady, so the CDUs are not the cause.', M]],
    verify: ['Confirm the batch schedule with the customer', 'Check CDU-D3 filter pressure under the higher flow'], veq: 'CDU-D3', unc: ['The customer has not confirmed the schedule change.'],
    opts: [{ id: 'defer', name: 'Ask the customer to delay the next batch to 21:00', eff: 'About 0.6 MW lower', lead: 'About 20 min', risk: 'Needs customer agreement', via: 'plan' }],
    sim: { x: 'min', unit: 'MW', name: 'Hall D heat load', dp: 1, thr: [{ y: 4.5, label: 'CDU limit with N+1 4.5 MW' }], hist: rng(s.now - 180, s.now, 36).map(t => [t, demandAt(s, t) - 4.3 + (t < s.now ? noise('hd' + Math.round(t), 0.03) : 0)]), base: rng(s.now, s.now + 240, 48).map(t => [t, demandAt(s, t) - 4.3]), band: rng(s.now, s.now + 240, 48).map(t => [t, demandLo(s, t, s.now) - 4.3, demandHi(s, t, s.now) - 4.3]), alt: sel => rng(s.now, s.now + 240, 48).map(t => [t, demandAt(s, t, evFor(s, sel)) - 4.3]), extra: { name: 'Customer schedule', pts: rng(s.now - 180, s.now + 240, 84).map(t => [t, schedD(t)]) } },
  });
  L.push({
    id: 'ch05', cat: 'Redundancy', sev: ch5 ? 'ok' : 'med', done: ch5, eq: ['CH-05'], systems: ['Chilled-water plant'], conf: 'Confirmed by provider',
    title: ch5 ? 'CH-05 is back in service' : 'CH-05 maintenance is running late', when: ch5 ? 'Closed' : 'Now to about 17:00', slot: [1, 3],
    sum: ch5 ? 'The plant has its 1.6 MW backup available again.' : 'Planned finish was 12:00. The provider now expects 17:00 because a controls board had to be sourced.', why: 'With CH-05 available, the N+1 limit would be 1.6 MW higher and today’s peak would fit.',
    next: ch5 ? 'None' : 'Get a firm return time from the provider', evidence: [{ l: 'CH-05 rated capacity', v: '1.6 MW', src: 'Nameplate', k: C }, { l: 'Expected return', v: ch5 ? 'Returned' : '17:00', src: 'Provider update, 12:00', k: 'Reported' }],
    factors: [['Controls board on back-order', 'Reported by the provider on site.', 'Reported']], verify: ['Confirm CH-05 return time with the provider on site'], veq: 'CH-05', unc: ['The 17:00 estimate depends on a parts delivery.'],
    opts: [], sim: null,
  });
  L.push({
    id: 'ct02', cat: 'Upcoming maintenance', sev: 'low', done: false, eq: ['CT-02'], systems: ['Condenser water'], conf: 'High', title: 'CT-02 gearbox oil change due in about 9 days', when: 'Around Aug 27', slot: [5, 5],
    sum: 'The gearbox has run 1,890 of its 2,000 hours at about 12 hours a day.', why: 'Skipping it raises the risk of a gearbox failure in hot weather. Doing it overnight costs no capacity.', next: 'Schedule for a night with a cool forecast',
    evidence: [{ l: 'Hours since service', v: '1,890 h of 2,000 h', src: 'CMMS', k: M }, { l: 'Fan speed', v: V(s, 'CT-02', 'spd'), src: 'BMS, normal', k: M }], factors: [['Normal wear interval', 'Based on run hours, not a fault.', C]], verify: ['Check gearbox oil level and color'], veq: 'CT-02', unc: ['Run hours could rise if towers are staged for longer.'],
    opts: [{ id: 'oil', name: 'Change gearbox oil overnight', eff: 'Resets the 2,000-hour interval', lead: '2 h', risk: 'Three cells carry overnight load', via: 'svc', eq: 'CT-02' }], sim: null,
  });
  const c3v = point('CH-03', 'eff', s)?.v, hdOver = Math.max(0, hd - sc), at = `at the ${clock(fx.T)} peak`, ef = id => eff(id) ? `−${eff(id).v.toFixed(1)} MW ${at}` : 'No effect ' + at, B = {
    capacity: { t: st.over ? 'Cooling redundancy below N+1' : capOpen ? 'Cooling redundancy at risk' : closing ? 'Cooling risk not yet closed' : 'Cooling redundancy holding', w: st.over ? 'Now' : o.early != null ? span(o, 'min') : null, imp: st.over ? `Demand is ${(st.dem - st.cap).toFixed(2)} MW over resilient capacity.` : o.mid != null ? 'After that point, one chiller failure could cause a shortfall.' : closing ? `Margin is back. ${clN} of ${cl.length} closure checks are done.` : o.early != null ? 'The top of the forecast range reaches the N+1 limit.' : 'Forecast demand stays within resilient capacity.' },
    ch03: { t: c3 ? 'CH-03 performance restored' : 'CH-03 performance degradation', w: c3 ? null : '6–11 days to alarm', imp: c3 ? 'Back in line with comparable chillers.' : 'About 50% more power per ton than comparable chillers.', f: ef('ch03'), how: 'Cleaning takes about 6 h', late: 1 },
    halld: { t: hdOver > 0.04 || pkOver > 0.04 ? 'Hall D load above schedule' : 'Hall D load back on schedule', w: 'Since 13:05', imp: hdOver > 0.04 ? `${hdOver.toFixed(1)} MW over now${pkOver > hdOver + 0.04 ? `, ${pkOver.toFixed(1)} MW over ${at}` : ''}.` : pkOver > 0.04 ? `On schedule now, ${pkOver.toFixed(1)} MW over ${at}.` : 'Back within the customer schedule.', f: ef('halld'), how: s.ev.defer != null ? 'Batch delay in place' : 'Delaying a batch recovers 0.6 MW' },
    ch05: { t: ch5 ? 'CH-05 back in service' : 'CH-05 maintenance overrun', w: ch5 ? null : 'Until about 17:00', imp: ch5 ? '1.6 MW of backup is available again.' : '1.6 MW of backup cooling is unavailable.', f: ef('ch05'), how: 'Due about 17:00', late: 1 },
    pue: { t: 'PUE above expected', w: 'Since Aug 6', imp: `${pue.toFixed(2)} against 1.40, about ${Math.round((pue - 1.4) * 400) * 10} kW extra.` },
    pump: { t: pmp ? 'CHWP-02 vibration back to normal' : 'CHWP-02 vibration rising', w: pmp ? null : '8–16 days to limit', imp: pmp ? 'Repaired.' : 'No BMS alarm. A standby pump is available.' },
    ct02: { t: 'CT-02 gearbox oil due', w: 'About 9 days', imp: '1,890 of 2,000 run hours used.' },
  };
  const ord = { crit: 0, high: 1, med: 2, low: 3, ok: 5 };
  L.forEach(i => { i.b = B[i.id]; i.rec = i.id === 'capacity' ? null : s.recs.find(r => r.ins === i.id && r.stage < 7) || s.recs.find(r => r.ins === i.id) || (i.eq.length === 1 ? openRec(s, i.eq[0]) : null); });
  return L.sort((a, b) => (a.done - b.done) || ord[a.sev] - ord[b.sev]);
}
export const span = (o, u = 'minutes') => o.early != null && o.late != null && o.late <= 240 ? `${o.early}–${o.late} ${u}` : `about ${o.mid ?? o.early} ${u}`;
/* While the capacity risk is open, the conditions that cause it sit under it */
export const DRIVERS = ['halld', 'ch05', 'ch03'];
export function grouped(L) {
  const A = L.filter(i => !i.done), cap = A.find(i => i.id === 'capacity'), kids = cap?.live ? DRIVERS.map(d => A.find(i => i.id === d)).filter(Boolean) : [];
  return A.filter(i => !kids.includes(i)).map(i => ({ i, kids: i === cap ? kids : [] }));
}
export { rng, rec };
