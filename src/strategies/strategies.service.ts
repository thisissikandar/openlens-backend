import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../database/prisma.service.js';
import { ChainsService } from '../chains/chains.service.js';
import { AnalyzeStrategyDto, SaveStrategyDto } from './strategy.dto.js';
import { blackScholesPrice, expiryPayoff, impliedVolatility, legGreeks, type Greeks, type OptionLeg, payoffSummary, timeToExpiryYears } from '../engine/options-engine.js';
import { MongoService } from '../database/mongo.service.js';

@Injectable()
export class StrategiesService {
  constructor(private readonly prisma: PrismaService, private readonly chains: ChainsService, private readonly mongo: MongoService) {}
  list(userId: string) { return this.prisma.strategy.findMany({ where: { userId }, include: { legs: true }, orderBy: { updatedAt: 'desc' } }); }
  async get(userId: string, id: string) {
    const value = await this.prisma.strategy.findFirst({ where: { userId, id }, include: { legs: true } });
    if (!value) throw new NotFoundException('Strategy not found');
    return value;
  }
  save(userId: string, dto: SaveStrategyDto) {
    return this.prisma.strategy.create({ data: { name: dto.name, underlying: dto.underlying, expiry: dto.expiry, userId, legs: { create: dto.legs.map(l => ({ side: l.side, type: l.type, expiry: l.expiry, strike: l.strike, lots: l.lots })) } }, include: { legs: true } });
  }
  async remove(userId: string, id: string) {
    const strategy = await this.prisma.strategy.findFirst({ where: { id, userId } });
    if (!strategy) throw new NotFoundException('Strategy not found');
    await this.prisma.strategy.delete({ where: { id } });
    return { deleted: true };
  }
  async analyze(userId: string, dto: AnalyzeStrategyDto) {
    const chain = await this.chains.get(userId, dto.chainId);
    const snapshotTime = new Date(chain.snapshotTime);
    const rate = Number(process.env.RISK_FREE_RATE ?? '0.065');
    if (!Number.isFinite(rate) || rate < -0.1 || rate > 1) throw new BadRequestException('RISK_FREE_RATE must be a decimal between -0.1 and 1');
    const modeled: Array<{ input: AnalyzeStrategyDto['legs'][number]; premium: number; years: number; iv: number | null; greeks: Greeks | null }> = [];
    for (const input of dto.legs) {
      const quote = chain.rows.find(row => row.strike === input.strike && row.type === input.type && row.expiry === input.expiry);
      if (!quote) throw new BadRequestException(`No ${input.strike} ${input.type} quote for ${input.expiry} in this snapshot`);
      let years: number;
      try { years = timeToExpiryYears(snapshotTime, input.expiry); }
      catch (error) { throw new BadRequestException((error as Error).message); }
      const iv = impliedVolatility(input.type, quote.ltp, chain.spot, input.strike, years, rate);
      modeled.push({ input, premium: quote.ltp, years, iv, greeks: iv === null ? null : legGreeks(input.type, input.side, chain.spot, input.strike, years, rate, iv, input.lots, chain.lotSize) });
    }
    const payoffLegs: OptionLeg[] = modeled.map(m => ({ side: m.input.side, type: m.input.type, strike: m.input.strike, lots: m.input.lots, premium: m.premium, volatility: m.iv ?? 0.2, lotSize: chain.lotSize }));
    const summary = payoffSummary(payoffLegs);
    const validGreeks = modeled.flatMap(m => m.greeks ? [m.greeks] : []);
    const netGreeks: Greeks | null = validGreeks.length ? validGreeks.reduce((s, g) => ({ delta: s.delta + g.delta, gamma: s.gamma + g.gamma, theta: s.theta + g.theta, vega: s.vega + g.vega }), { delta: 0, gamma: 0, theta: 0, vega: 0 }) : null;
    const low = Math.max(chain.spot * 0.75, Math.min(...dto.legs.map(l => l.strike)) * 0.8);
    const high = Math.max(chain.spot * 1.25, Math.max(...dto.legs.map(l => l.strike)) * 1.2);
    const curve = Array.from({ length: 81 }, (_, i) => {
      const spot = low + (high - low) * i / 80;
      const today = modeled.reduce((sum, m) => sum + (m.iv === null ? 0 : (m.input.side === 'BUY' ? 1 : -1) * (blackScholesPrice(m.input.type, spot, m.input.strike, m.years, rate, m.iv) - m.premium) * m.input.lots * chain.lotSize), 0);
      return { spot, expiryPnl: expiryPayoff(payoffLegs, spot), todayPnl: today };
    });
    const todayPnl = modeled.reduce((sum, m) => sum + (m.iv === null ? 0 : (m.input.side === 'BUY' ? 1 : -1) * (blackScholesPrice(m.input.type, chain.spot, m.input.strike, m.years, rate, m.iv) - m.premium) * m.input.lots * chain.lotSize), 0);
    const legs = modeled.map(m => ({ side: m.input.side, type: m.input.type, strike: m.input.strike, lots: m.input.lots, expiry: m.input.expiry, premium: m.premium, iv: m.iv, ivError: m.iv === null ? 'No valid implied volatility for this LTP' : null, yearsToExpiry: m.years, greeks: m.greeks }));
    const result = { chainId: dto.chainId, symbol: chain.symbol, spot: chain.spot, lotSize: chain.lotSize, riskFreeRate: rate, legs, netGreeks, ...summary, curve, todayPnl, todayPnlPartial: modeled.some(m => m.iv === null) };
    await this.mongo.results.create({ userId, chainId: dto.chainId, input: dto, result });
    return result;
  }
}
