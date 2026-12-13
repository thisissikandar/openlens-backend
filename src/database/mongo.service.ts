import { Injectable, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import mongoose, { Connection, Model } from 'mongoose';
import { ChainSnapshotSchema } from '../snapshots/schemas/chain-snapshot.schema.js';
import { ResultSnapshotSchema } from '../snapshots/schemas/result-snapshot.schema.js';

@Injectable()
export class MongoService implements OnModuleInit, OnModuleDestroy {
  private readonly connection: Connection;
  readonly chains: Model<any>;
  readonly results: Model<any>;
  constructor() {
    this.connection = mongoose.createConnection(process.env.MONGODB_URI || 'mongodb://localhost:27017/optionlens');
    this.chains = this.connection.model('ChainSnapshot', ChainSnapshotSchema);
    this.results = this.connection.model('ResultSnapshot', ResultSnapshotSchema);
  }
  async onModuleInit() { await this.connection.asPromise(); }
  async onModuleDestroy() { await this.connection.close(); }
}
