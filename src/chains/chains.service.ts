import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { MongoService } from '../database/mongo.service.js';
import { validateChainCsv } from '../engine/option-chain.js';

export interface ChainRecord { _id: { toString(): string }; userId: string; symbol: string; expiries: string[]; spot: number; lotSize: number; snapshotTime: Date; rows: Array<{ strike: number; type: 'CE' | 'PE'; expiry: string; ltp: number; bid: number; ask: number; oi: number; symbol: string }> }

@Injectable()
export class ChainsService {
  constructor(private readonly mongo: MongoService) {}
  async upload(userId: string, dto: { symbol: string; spot: number; lotSize: number; snapshotTime: string }, text: string) {
    const checked = validateChainCsv(text, { spot: dto.spot, lotSize: dto.lotSize, snapshotTime: dto.snapshotTime });
    if (checked.errors.length) throw new BadRequestException({ message: 'Option chain validation failed', errors: checked.errors });
    if (!checked.rows.length) throw new BadRequestException('The option chain has no valid rows');
    if (checked.rows.some(row => row.symbol.toUpperCase() !== dto.symbol.toUpperCase())) throw new BadRequestException('CSV symbols must match the selected underlying');
    const expiries = [...new Set(checked.rows.map(r => r.expiry))];
    return this.mongo.chains.create({ userId, symbol: dto.symbol.toUpperCase(), expiry: expiries[0], expiries, spot: dto.spot, lotSize: dto.lotSize, snapshotTime: new Date(dto.snapshotTime), rows: checked.rows });
  }
  async list(userId: string) {
    return this.mongo.chains.find({ userId }).select('_id symbol expiries spot lotSize snapshotTime createdAt').sort({ createdAt: -1 }).lean();
  }
  async get(userId: string, id: string): Promise<ChainRecord> {
    const snapshot = await this.mongo.chains.findOne({ _id: id, userId }).lean();
    if (!snapshot) throw new NotFoundException('Chain snapshot not found');
    return snapshot as unknown as ChainRecord;
  }
}
