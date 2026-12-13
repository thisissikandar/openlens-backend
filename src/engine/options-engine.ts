export type OptionType = 'CE' | 'PE';
export type Side = 'BUY' | 'SELL';

export interface OptionLeg {
  type: OptionType;
  side: Side;
  strike: number;
  premium: number;
  lots: number;
  lotSize: number;
  volatility: number;
}
export interface Greeks { delta: number; gamma: number; theta: number; vega: number }
export interface PayoffSummary { maxProfit: number | 'Unlimited'; maxLoss: number | 'Unlimited'; breakevens: number[] }
const direction = (side: Side) => side === 'BUY' ? 1 : -1;
const positive = (n: number) => Number.isFinite(n) && n > 0;
const pdf = (x: number) => Math.exp(-x * x / 2) / Math.sqrt(2 * Math.PI);

function cdf(x: number): number {
  const z = Math.abs(x), t = 1 / (1 + 0.2316419 * z);
  const p = t * (0.319381530 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  const tail = pdf(z) * p;
  return x >= 0 ? 1 - tail : tail;
}

export function blackScholesPrice(type: OptionType, spot: number, strike: number, years: number, rate: number, volatility: number): number {
  if (!positive(spot) || !positive(strike) || !Number.isFinite(years) || years < 0 || !positive(volatility) || !Number.isFinite(rate)) throw new Error('Invalid Black–Scholes inputs');
  if (years === 0) return type === 'CE' ? Math.max(spot - strike, 0) : Math.max(strike - spot, 0);
  const rootT = Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rate + volatility ** 2 / 2) * years) / (volatility * rootT);
  const d2 = d1 - volatility * rootT;
  return type === 'CE'
    ? spot * cdf(d1) - strike * Math.exp(-rate * years) * cdf(d2)
    : strike * Math.exp(-rate * years) * cdf(-d2) - spot * cdf(-d1);
}

export function impliedVolatility(type: OptionType, marketPrice: number, spot: number, strike: number, years: number, rate: number): number | null {
  if (![marketPrice, spot, strike, years].every(positive) || !Number.isFinite(rate)) return null;
  const discountedStrike = strike * Math.exp(-rate * years);
  const lower = type === 'CE' ? Math.max(spot - discountedStrike, 0) : Math.max(discountedStrike - spot, 0);
  const upper = type === 'CE' ? spot : discountedStrike;
  if (marketPrice < lower - 1e-8 || marketPrice >= upper) return null;
  let lo = 1e-6, hi = 5;
  if (blackScholesPrice(type, spot, strike, years, rate, hi) < marketPrice) return null;
  for (let i = 0; i < 100; i++) {
    const mid = (lo + hi) / 2, price = blackScholesPrice(type, spot, strike, years, rate, mid);
    if (Math.abs(price - marketPrice) < 1e-8) return mid;
    if (price < marketPrice) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

export function legGreeks(type: OptionType, side: Side, spot: number, strike: number, years: number, rate: number, volatility: number, lots = 1, lotSize = 1): Greeks {
  if (![spot, strike, years, volatility, lots, lotSize].every(positive) || !Number.isFinite(rate)) throw new Error('Invalid Greek inputs');
  const rootT = Math.sqrt(years);
  const d1 = (Math.log(spot / strike) + (rate + volatility ** 2 / 2) * years) / (volatility * rootT);
  const d2 = d1 - volatility * rootT, density = pdf(d1);
  const callDelta = cdf(d1);
  const delta = type === 'CE' ? callDelta : callDelta - 1;
  const gamma = density / (spot * volatility * rootT);
  const vega = spot * density * rootT / 100;
  const thetaAnnual = type === 'CE'
    ? -spot * density * volatility / (2 * rootT) - rate * strike * Math.exp(-rate * years) * cdf(d2)
    : -spot * density * volatility / (2 * rootT) + rate * strike * Math.exp(-rate * years) * cdf(-d2);
  const scale = direction(side) * lots * lotSize;
  return { delta: delta * scale, gamma: gamma * scale, theta: thetaAnnual / 365 * scale, vega: vega * scale };
}

export function netGreeks(legs: OptionLeg[], spot: number, years: number, rate: number): Greeks {
  return legs.reduce((sum, leg) => {
    const g = legGreeks(leg.type, leg.side, spot, leg.strike, years, rate, leg.volatility, leg.lots, leg.lotSize);
    sum.delta += g.delta; sum.gamma += g.gamma; sum.theta += g.theta; sum.vega += g.vega;
    return sum;
  }, { delta: 0, gamma: 0, theta: 0, vega: 0 });
}

export function expiryPayoff(legs: OptionLeg[], spot: number): number {
  return legs.reduce((total, leg) => {
    const intrinsic = leg.type === 'CE' ? Math.max(spot - leg.strike, 0) : Math.max(leg.strike - spot, 0);
    return total + direction(leg.side) * (intrinsic - leg.premium) * leg.lots * leg.lotSize;
  }, 0);
}

export function pnlToday(legs: OptionLeg[], spot: number, years: number, rate: number): number {
  return legs.reduce((sum, leg) => sum + direction(leg.side) * (blackScholesPrice(leg.type, spot, leg.strike, years, rate, leg.volatility) - leg.premium) * leg.lots * leg.lotSize, 0);
}

export function payoffSummary(legs: OptionLeg[]): PayoffSummary {
  if (!legs.length) return { maxProfit: 0, maxLoss: 0, breakevens: [] };
  const strikes = [...new Set(legs.map(l => l.strike))].sort((a, b) => a - b), xs = [0, ...strikes];
  const ys = xs.map(x => expiryPayoff(legs, x));
  const slope = legs.reduce((sum, l) => sum + (l.type === 'CE' ? direction(l.side) * l.lots * l.lotSize : 0), 0);
  const roots: number[] = [];
  for (let i = 0; i < xs.length - 1; i++) {
    if (Math.abs(ys[i]) < 1e-8) roots.push(xs[i]);
    if (ys[i] * ys[i + 1] < 0) roots.push(xs[i] + (xs[i + 1] - xs[i]) * -ys[i] / (ys[i + 1] - ys[i]));
  }
  const lastX = strikes.at(-1)!, lastY = expiryPayoff(legs, lastX);
  if (Math.abs(lastY) < 1e-8) roots.push(lastX);
  if (slope && lastX - lastY / slope > lastX) roots.push(lastX - lastY / slope);
  const min = slope < 0 ? -Infinity : Math.min(...ys);
  const max = slope > 0 ? Infinity : Math.max(...ys);
  return { maxProfit: max === Infinity ? 'Unlimited' : max, maxLoss: min === -Infinity ? 'Unlimited' : Math.abs(min), breakevens: [...new Set(roots.map(x => Math.round(x * 1e8) / 1e8))].sort((a, b) => a - b) };
}

export function timeToExpiryYears(snapshot: Date, expiryDate: string): number {
  if (!Number.isFinite(snapshot.getTime())) throw new Error('Invalid snapshot time');
  const expiry = new Date(`${expiryDate}T15:30:00+05:30`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(expiryDate) || !Number.isFinite(expiry.getTime()) || expiry.toISOString().slice(0, 10) !== expiryDate) throw new Error('Expiry must be YYYY-MM-DD');
  const ms = expiry.getTime() - snapshot.getTime();
  if (ms <= 0) throw new Error('Snapshot must be before expiry at 15:30 IST');
  return ms / 86_400_000 / 365;
}
