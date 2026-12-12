export const law = (number, id) => [number, `https://vanban.chinhphu.vn/?docid=${id}&pageid=27160`];

export const sources = {
  pit: [law('109/2025/QH15', 216495), law('253/2026/NĐ-CP', 218684)],
  salary: [law('110/2025/UBTVQH15', 215927), law('161/2026/NĐ-CP', 218107), law('293/2025/NĐ-CP', 215832), law('399/2026/NĐ-CP', 220166)],
  vat: [law('48/2024/QH15', 212476), law('204/2025/QH15', 214209), law('174/2025/NĐ-CP', 214310)],
  household: [law('141/2026/NĐ-CP', 217960), law('398/2026/NĐ-CP', 220138)],
  cit: [law('67/2025/QH15', 214607), law('320/2025/NĐ-CP', 216219), law('141/2026/NĐ-CP', 217960), law('398/2026/NĐ-CP', 220138)],
  changes: ['33/2026/QH16', 'https://vanban.org/van-ban/luat-sua-doi-luat-thue-tndn-va-2-luat-2026-33-2026-qh16'],
  fct: [law('20/2026/TT-BTC', 217191), law('69/2025/TT-BTC', 214417), law('320/2025/NĐ-CP', 216219)],
  excise: [law('66/2025/QH15', 214598), law('09/2026/QH16', 218095), law('360/2025/NĐ-CP', 216390), law('45/2026/NQ-CP', 220165)],
  customs: [law('107/2016/QH13', 184599), law('48/2024/QH15', 212476)],
  resources: [law('45/2009/QH12', 92487)],
  environment: [law('57/2010/QH12', 98568), law('579/2018/UBTVQH14', 195114), law('109/2025/UBTVQH15', 215926)],
  land: [law('48/2010/QH12', 96038), law('153/2011/TT-BTC', 153857)],
  farm: [law('216/2025/QH15', 214402)],
  globe: [law('107/2023/QH15', 209231), law('236/2025/NĐ-CP', 215112)],
};

export const million = 1_000_000;
export const billion = 1_000_000_000;
export const allowance = 20 * million;
export const cutoff = billion;
export const periods = {
  2026: { reducedVat: true, payrollRegions: [5310000, 4730000, 4140000, 3700000], householdElection: 3 * billion, payrollCarveout: .094, assetCarveout: .074 },
  2027: { reducedVat: false, payrollRegions: [5700000, 5080000, 4450000, 4040000], householdElection: 10 * billion, payrollCarveout: .092, assetCarveout: .072 },
};

export const round = (n) => Math.round(n);
export const positive = (n) => Math.max(0, n);
export const taxAt = (amount, rate) => round(amount * rate / 100);

export function progressivePit(base) {
  let lower = 0;
  return [[10, 5], [30, 10], [60, 20], [100, 30], [Infinity, 35]].map(([limit, rate]) => {
    const upper = limit * million;
    const slice = positive(Math.min(base, upper) - lower);
    lower = upper;
    return { rate, slice, tax: slice * rate / 100 };
  });
}

export function payroll(gross, a, period) {
  const insured = a.insuranceBase ?? gross;
  const coreCap = 20 * 2_530_000;
  const uiCap = 20 * period.payrollRegions[a.region];
  const bhxh = a.core ? taxAt(Math.min(insured, coreCap), 8) : 0;
  const bhyt = a.core ? taxAt(Math.min(insured, coreCap), 1.5) : 0;
  const bhtn = a.ui ? taxAt(Math.min(insured, uiCap), 1) : 0;
  const deductions = 15_500_000 + a.dependants * 6_200_000 + a.other;
  const base = positive(gross - a.exempt - bhxh - bhyt - bhtn - deductions);
  const bands = progressivePit(base);
  const tax = round(bands.reduce((sum, b) => sum + b.tax, 0));
  return { gross, bhxh, bhyt, bhtn, deductions, base, bands, tax, net: gross - bhxh - bhyt - bhtn - tax };
}

export function grossFromNet(net, a, period) {
  let low = Math.max(net, a.exempt, a.insuranceBase ?? 0);
  // Solve on the continuous, piecewise-monotonic schedule, then check nearby
  // integer amounts. Independently rounded insurance items can produce a dip.
  const netBeforeRounding = (gross) => {
    const insured = a.insuranceBase ?? gross;
    const insurance = (a.core ? Math.min(insured, 50_600_000) * .095 : 0)
      + (a.ui ? Math.min(insured, 20 * period.payrollRegions[a.region]) * .01 : 0);
    const base = positive(gross - a.exempt - insurance - 15_500_000 - a.dependants * 6_200_000 - a.other);
    return gross - insurance - progressivePit(base).reduce((sum, b) => sum + b.tax, 0);
  };
  let high = Math.max(low + million, net * 2 + 20 * million);
  const floor = low;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    if (netBeforeRounding(mid) >= net) high = mid;
    else low = mid + 1;
  }
  let best = payroll(low, a, period);
  for (let g = Math.max(floor, low - 8); g <= low + 8; g++) {
    const candidate = payroll(g, a, period);
    if (Math.abs(candidate.net - net) < Math.abs(best.net - net) || (candidate.net === best.net && candidate.gross < best.gross)) best = candidate;
  }
  return best;
}

export function vatPrice(input, rate, inclusive) {
  const subtotal = inclusive ? round(input / (1 + rate / 100)) : input;
  const tax = inclusive ? input - subtotal : taxAt(input, rate);
  return { subtotal, tax, total: subtotal + tax };
}

export function foreignContractor(amount, vatRate, citRate, mode, citBasis) {
  // Both scenarios model one taxable contract component. Classification of
  // the CIT revenue under the applicable rules/contract is done by the user.
  const v = vatRate / 100;
  const c = citRate / 100;
  const inclusive = citBasis === 'with-vat';
  const netFactor = inclusive ? 1 - v - c : (1 - v) * (1 - c);
  if (netFactor <= 0) return null;
  const vatBase = mode === 'net' ? amount / netFactor
    : mode === 'ex-vat' ? amount / (1 - v) : amount;
  const vat = taxAt(vatBase, vatRate);
  const citBase = inclusive ? vatBase : vatBase * (1 - v);
  const cit = taxAt(citBase, citRate);
  const total = round(vatBase);
  return { vatBase: total, citBase: round(citBase), vat, cit, total, supplier: total - vat - cit };
}

export function landBands(area, limit) {
  return [[Math.min(area, limit), .03], [Math.min(positive(area - limit), 3 * limit), .07], [positive(area - 4 * limit), .15]];
}
