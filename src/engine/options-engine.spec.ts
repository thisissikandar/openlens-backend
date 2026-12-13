import { blackScholesPrice, expiryPayoff, impliedVolatility, payoffSummary, type OptionLeg } from './options-engine.js';
import { validateChainCsv } from './option-chain.js';
import { readFileSync } from 'node:fs';

const leg = (type: 'CE' | 'PE', side: 'BUY' | 'SELL', strike: number, premium: number): OptionLeg => ({ type, side, strike, premium, lots: 1, lotSize: 75, volatility: 0.2 });

describe('options engine', () => {
  it('calculates iron-condor max profit, max loss and both exact breakevens', () => {
    const result = payoffSummary([leg('PE', 'BUY', 90, 1), leg('PE', 'SELL', 100, 4), leg('CE', 'SELL', 110, 4), leg('CE', 'BUY', 120, 1)]);
    expect(result).toEqual({ maxProfit: 450, maxLoss: 300, breakevens: [94, 116] });
  });
  it('reports unlimited loss for a short straddle', () => {
    const result = payoffSummary([leg('CE', 'SELL', 100, 8), leg('PE', 'SELL', 100, 7)]);
    expect(result.maxProfit).toBe(1125); expect(result.maxLoss).toBe('Unlimited'); expect(result.breakevens).toEqual([85, 115]);
  });
  it('recovers a known implied volatility', () => {
    const price = blackScholesPrice('CE', 100, 100, 0.5, 0.065, 0.28);
    expect(impliedVolatility('CE', price, 100, 100, 0.5, 0.065)).toBeCloseTo(0.28, 5);
  });
  it('satisfies put-call parity', () => {
    const s = 22500, k = 22400, t = 0.25, r = 0.065, v = 0.19;
    const c = blackScholesPrice('CE', s, k, t, r, v), p = blackScholesPrice('PE', s, k, t, r, v);
    expect(c - p).toBeCloseTo(s - k * Math.exp(-r * t), 7);
    expect(expiryPayoff([leg('CE', 'BUY', 100, 10)], 120)).toBe(750);
  });
  it('reports the failing row for invalid chain quotes', () => {
    const result = validateChainCsv('symbol,expiry,strike,type,ltp,bid,ask,oi\nNIFTY,2027-01-28,22000,CE,100,105,99,10\nNIFTY,2027-01-28,22000,CE,-1,1,2,10', { spot: 22050, lotSize: 75, snapshotTime: '2026-12-12T10:00:00+05:30' });
    expect(result.errors).toEqual([{ row: 2, message: 'bid cannot exceed ask' }, { row: 3, message: 'prices and open interest cannot be negative' }]);
  });
  it('validates the included demo chain and recovers IV for every quote', () => {
    const snapshot = { spot: 22500, lotSize: 75, snapshotTime: '2026-12-12T10:00:00+05:30' };
    const parsed = validateChainCsv(readFileSync(new URL('../../../sample-chain.csv', import.meta.url), 'utf8'), snapshot);
    expect(parsed.errors).toEqual([]);
    expect(parsed.rows.length).toBeGreaterThan(0);
    const years = (expiry: string) => (new Date(`${expiry}T15:30:00+05:30`).getTime() - new Date(snapshot.snapshotTime).getTime()) / 86_400_000 / 365;
    expect(parsed.rows.every(q => impliedVolatility(q.type, q.ltp, snapshot.spot, q.strike, years(q.expiry), 0.065) !== null)).toBe(true);
  });
});
