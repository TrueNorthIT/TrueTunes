import test from 'node:test';
import assert from 'node:assert/strict';
import type { HttpRequest, InvocationContext } from '@azure/functions';
import { WRAPPED_CUTOFFS } from '../shared/wrapped';
import { clearWrappedCache, createWrappedHandler, WrappedLoader } from '../functions/wrapped';

const errors: unknown[][] = [];
const ctx = { log() {}, error: (...a: unknown[]) => errors.push(a) } as unknown as InvocationContext;
const req = (year?: string): HttpRequest =>
  ({ query: new URLSearchParams(year === undefined ? '' : `year=${year}`) }) as unknown as HttpRequest;

async function withConn<T>(fn: () => Promise<T>): Promise<T> {
  const prev = process.env['COSMOS_CONNECTION_STRING'];
  process.env['COSMOS_CONNECTION_STRING'] = 'AccountEndpoint=https://x.invalid/;AccountKey=eA==;';
  try {
    return await fn();
  } finally {
    if (prev === undefined) delete process.env['COSMOS_CONNECTION_STRING'];
    else process.env['COSMOS_CONNECTION_STRING'] = prev;
  }
}

test('an invalid year is a 400 and never touches Cosmos', async () => {
  let loads = 0;
  const handler = createWrappedHandler((async () => {
    loads++;
    throw new Error('should not load');
  }) as WrappedLoader);
  for (const bad of ['2025', '2999', 'abc', '2026.5']) {
    const res = await withConn(() => handler(req(bad), ctx));
    assert.equal(res.status, 400, bad);
  }
  assert.equal(loads, 0);
});

test('a loader failure is a generic 500 that does not echo the exception', async () => {
  clearWrappedCache();
  errors.length = 0;
  const handler = createWrappedHandler((async () => {
    throw new Error('AccountKey=secret-should-not-leak');
  }) as WrappedLoader);
  const res = await withConn(() => handler(req('2026'), ctx));
  assert.equal(res.status, 500);
  assert.ok(!JSON.stringify(res.jsonBody).includes('secret'));
  assert.equal(errors.length, 1);
});

test('the query window brackets a year that has no cut-off with a margin', async () => {
  clearWrappedCache();
  const seen: number[][] = [];
  const handler = createWrappedHandler((async (_c: string, from: number, to: number) => {
    seen.push([from, to]);
    throw new Error('stop after recording');
  }) as WrappedLoader);
  // 2027 has no entry in WRAPPED_CUTOFFS, so the whole calendar year is read.
  assert.equal(WRAPPED_CUTOFFS[2027], undefined);
  await withConn(() => handler(req('2027'), ctx));
  const [from, to] = seen[0];
  assert.ok(from < Date.UTC(2027, 0, 1) && Date.UTC(2027, 0, 1) - from <= 2 * 86_400_000);
  assert.ok(to > Date.UTC(2028, 0, 1) && to - Date.UTC(2028, 0, 1) <= 2 * 86_400_000);
});

test('the query window of a year with a cut-off ends at the cut-off plus the margin', async () => {
  clearWrappedCache();
  const seen: number[][] = [];
  const handler = createWrappedHandler((async (_c: string, from: number, to: number) => {
    seen.push([from, to]);
    throw new Error('stop after recording');
  }) as WrappedLoader);
  await withConn(() => handler(req('2026'), ctx));
  const [from, to] = seen[0];
  const cutoff = WRAPPED_CUTOFFS[2026];
  assert.ok(from < Date.UTC(2026, 0, 1) && Date.UTC(2026, 0, 1) - from <= 2 * 86_400_000);
  assert.ok(to >= cutoff && to - cutoff <= 2 * 86_400_000, 'window must end at or before cut-off + margin');
  assert.ok(to < Date.UTC(2027, 0, 1), 'window must not run to the end of the year');
});
