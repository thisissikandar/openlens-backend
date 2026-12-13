export interface OptionQuote { symbol: string; expiry: string; strike: number; type: 'CE' | 'PE'; ltp: number; bid: number; ask: number; oi: number }
export interface ChainMetadata { spot: number; lotSize: number; snapshotTime: string }
export interface ChainValidation { rows: OptionQuote[]; errors: Array<{ row: number; message: string }> }
const required = ['symbol', 'expiry', 'strike', 'type', 'ltp', 'bid', 'ask', 'oi'] as const;

function parseCsv(input: string): string[][] {
  const rows: string[][] = []; let row: string[] = [], cell = '', quoted = false;
  for (let i = 0; i < input.length; i++) {
    const c = input[i];
    if (quoted) {
      if (c === '"' && input[i + 1] === '"') { cell += '"'; i++; }
      else if (c === '"') quoted = false;
      else cell += c;
    } else if (c === '"' && !cell.length) quoted = true;
    else if (c === ',') { row.push(cell.trim()); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && input[i + 1] === '\n') i++;
      row.push(cell.trim()); if (row.some(Boolean)) rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (quoted) throw new Error('CSV has an unterminated quoted field');
  row.push(cell.trim()); if (row.some(Boolean)) rows.push(row);
  return rows;
}

export function validateChainCsv(csv: string, meta: ChainMetadata): ChainValidation {
  let parsed: string[][];
  try { parsed = parseCsv(csv.replace(/^\uFEFF/, '')); }
  catch (error) { return { rows: [], errors: [{ row: 1, message: (error as Error).message }] }; }
  if (!parsed.length) return { rows: [], errors: [{ row: 1, message: 'CSV is empty' }] };
  const headers = parsed[0].map(h => h.toLowerCase()), missing = required.filter(h => !headers.includes(h));
  if (missing.length) return { rows: [], errors: [{ row: 1, message: `Missing columns: ${missing.join(', ')}` }] };
  const rows: OptionQuote[] = [], errors: ChainValidation['errors'] = [], seen = new Set<string>();
  parsed.slice(1).forEach((cells, i) => {
    const rowNo = i + 2, get = (key: typeof required[number]) => cells[headers.indexOf(key)];
    const fail = (message: string) => errors.push({ row: rowNo, message });
    if (cells.length !== headers.length) return fail(`Expected ${headers.length} fields, received ${cells.length}`);
    const symbol = get('symbol'), expiry = get('expiry'), strike = Number(get('strike')), type = get('type').toUpperCase();
    const ltp = Number(get('ltp')), bid = Number(get('bid')), ask = Number(get('ask')), oi = Number(get('oi'));
    if (!symbol || !expiry) return fail('symbol and expiry are required');
    const expiryDate = new Date(`${expiry}T15:30:00+05:30`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(expiry) || !Number.isFinite(expiryDate.getTime()) || expiryDate.toISOString().slice(0, 10) !== expiry) return fail('expiry must be a valid YYYY-MM-DD date');
    if (!Number.isFinite(strike) || strike <= 0) return fail('strike must be positive');
    if (type !== 'CE' && type !== 'PE') return fail('type must be CE or PE');
    if (![ltp, bid, ask, oi].every(Number.isFinite)) return fail('ltp, bid, ask and oi must be numbers');
    if ([ltp, bid, ask, oi].some(n => n < 0)) return fail('prices and open interest cannot be negative');
    if (bid > ask) return fail('bid cannot exceed ask');
    const key = `${strike}:${type}`;
    if (seen.has(key)) return fail(`duplicate strike + type (${strike} ${type})`);
    seen.add(key); rows.push({ symbol, expiry, strike, type, ltp, bid, ask, oi });
  });
  if (!(meta.spot > 0) || !Number.isFinite(meta.spot)) errors.push({ row: 0, message: 'spot must be positive' });
  if (!Number.isInteger(meta.lotSize) || meta.lotSize <= 0) errors.push({ row: 0, message: 'lot size must be a positive integer' });
  if (!Number.isFinite(Date.parse(meta.snapshotTime))) errors.push({ row: 0, message: 'snapshot time must be valid' });
  return { rows, errors };
}
