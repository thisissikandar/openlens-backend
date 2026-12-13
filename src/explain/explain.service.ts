import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { EXPLAIN_SYSTEM_PROMPT } from './explain.prompt.js';

export interface ExplainProvider { explain(legs: Record<string, unknown>[], results: Record<string, unknown>): Promise<string> }

export function containsOnlySuppliedNumbers(text: string, input: unknown): boolean {
  const source = JSON.stringify(input);
  const allowed = new Set((source.match(/-?\d+(?:\.\d+)?/g) || []).map(n => Number(n)));
  const emitted = text.match(/-?\d[\d,]*(?:\.\d+)?%?/g) || [];
  return emitted.every(raw => allowed.has(Number(raw.replace(/[,%]/g, ''))));
}

@Injectable()
export class MockExplainProvider implements ExplainProvider {
  async explain(legs: Record<string, unknown>[], results: Record<string, unknown>): Promise<string> {
    const descriptions = legs.map(l => `${String(l.side)} ${String(l.type)} at strike ${String(l.strike)}`).join(', ');
    const greeks = results.netGreeks as Record<string, unknown> | undefined;
    const theta = JSON.stringify(greeks?.theta ?? null), vega = JSON.stringify(greeks?.vega ?? null);
    return `This strategy contains ${descriptions}. The expiry breakevens are ${JSON.stringify(results.breakevens)}.\n\nThe reported maximum loss is ${JSON.stringify(results.maxLoss)}. This is the worst-case figure in the supplied expiry analysis.\n\nTime and volatility affect option values before expiry. Net theta is ${theta} per calendar day and net vega is ${vega} per one volatility point. This is an explanation of the supplied analysis, not a recommendation.`;
  }
}

@Injectable()
export class RemoteExplainProvider implements ExplainProvider {
  async explain(legs: Record<string, unknown>[], results: Record<string, unknown>): Promise<string> {
    const apiKey = process.env.LLM_API_KEY;
    if (!apiKey) throw new ServiceUnavailableException('LLM_API_KEY is not configured');
    const response = await fetch(process.env.LLM_API_URL || 'https://api.openai.com/v1/chat/completions', {
      method: 'POST', headers: { authorization: `Bearer ${apiKey}`, 'content-type': 'application/json' },
      body: JSON.stringify({ model: process.env.LLM_MODEL || 'gpt-4o-mini', temperature: 0.2, messages: [{ role: 'system', content: EXPLAIN_SYSTEM_PROMPT }, { role: 'user', content: JSON.stringify({ legs, results }) }] }),
      signal: AbortSignal.timeout(20_000),
    });
    if (!response.ok) throw new ServiceUnavailableException(`Explanation provider returned ${response.status}`);
    const json = await response.json() as { choices?: Array<{ message?: { content?: string } }> };
    const content = json.choices?.[0]?.message?.content;
    if (!content) throw new ServiceUnavailableException('Explanation provider returned no text');
    if (!containsOnlySuppliedNumbers(content, { legs, results })) throw new ServiceUnavailableException('Explanation provider returned a number that was not present in the analysis');
    return content;
  }
}

@Injectable()
export class ExplainService {
  private readonly provider: ExplainProvider = process.env.LLM_PROVIDER === 'remote' ? new RemoteExplainProvider() : new MockExplainProvider();
  explain(legs: Record<string, unknown>[], results: Record<string, unknown>) { return this.provider.explain(legs, results); }
}
