// /genius through the gateway (gatewayGenius.ts):
//
//   GEN-1  Signed-in callers only; nothing is fetched for anyone else.
//   GEN-2  /genius/api reaches api.genius.com with the gateway's token, never the caller's.
//   GEN-3  /genius/web reaches genius.com/api with nothing added.
//   GEN-4  Only the paths and query parameters the app uses; nothing else is fetched.
//   GEN-5  Genius's failures come back as a status only; no token means 503 for /genius/api.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createGatewayHandler } from './gatewayHttp';
import { GENIUS_API_ORIGIN, GENIUS_WEB_ORIGIN, geniusTokenFrom } from './gatewayGenius';
import { bodyJson, bodyText, createStubSession, gatewayRequest, header, reply, stubVerify } from './gatewayKit.testkit';

const TOKEN = 'genius-token-for-the-gateway';

interface Call {
  url: URL;
  headers: Headers;
  redirect: string | undefined;
}

function rig(opts: { token?: string | null; responder?: () => Response } = {}) {
  const calls: Call[] = [];
  const logs: string[] = [];
  const responder =
    opts.responder ??
    (() =>
      reply(200, JSON.stringify({ response: { ok: true } }), { 'content-type': 'application/json; charset=utf-8' }));
  const fetchFake = (async (input: Parameters<typeof fetch>[0], init: RequestInit = {}) => {
    calls.push({ url: new URL(String(input)), headers: new Headers(init.headers), redirect: init.redirect });
    return responder();
  }) as typeof fetch;
  const handler = createGatewayHandler({
    session: createStubSession().session,
    fetch: fetchFake,
    verify: stubVerify().verify,
    log: (msg) => void logs.push(msg),
    ...(opts.token === null ? {} : { geniusToken: opts.token ?? TOKEN }),
  });
  return {
    calls,
    logs,
    send: (url: string, init?: Parameters<typeof gatewayRequest>[1]) => handler(gatewayRequest(url, init)),
  };
}

const only = (calls: Call[]): Call => {
  assert.equal(calls.length, 1, `Expected one upstream call, got ${calls.map((c) => c.url.href).join(', ')}`);
  return calls[0] as Call;
};

// ── GEN-1 ──────────────────────────────────────────────────────────────────────

for (const path of ['/genius/api/search?q=x', '/genius/web/search/artist?q=x']) {
  for (const [why, auth] of [
    ['no Authorization header', null],
    ['a token that does not verify', 'Bearer forged'],
  ] as const) {
    test(`GEN-1: ${path} with ${why} gets 401 and nothing is fetched`, async () => {
      const r = rig();
      const res = await r.send(path, { auth });
      assert.equal(res.status, 401);
      assert.equal(r.calls.length, 0);
    });
  }
}

// ── GEN-2 ──────────────────────────────────────────────────────────────────────

test('GEN-2: /genius/api/search reaches api.genius.com with the gateway’s token and comes back as JSON', async () => {
  const r = rig();
  const res = await r.send('/genius/api/search?q=Halo%20Beyonc%C3%A9');
  assert.equal(res.status, 200);
  assert.deepEqual(bodyJson(res), { response: { ok: true } });
  assert.equal(header(res, 'content-type'), 'application/json');
  assert.equal(header(res, 'x-content-type-options'), 'nosniff');
  const call = only(r.calls);
  assert.equal(call.url.origin, GENIUS_API_ORIGIN);
  assert.equal(call.url.pathname, '/search');
  assert.equal(call.url.searchParams.get('q'), 'Halo Beyoncé');
  assert.equal(call.headers.get('authorization'), `Bearer ${TOKEN}`);
  assert.equal(call.redirect, 'manual');
});

test('GEN-2: songs and artists by id are open', async () => {
  for (const path of ['/genius/api/songs/123', '/genius/api/artists/45']) {
    const r = rig();
    assert.equal((await r.send(path)).status, 200, path);
    assert.equal(only(r.calls).url.href, `${GENIUS_API_ORIGIN}${path.slice('/genius/api'.length)}`);
  }
});

test('GEN-2: none of the caller’s headers reach Genius, least of all its own token', async () => {
  const r = rig();
  await r.send('/genius/api/songs/1', { headers: { cookie: 'sid=1', 'x-custom': 'y', 'user-agent': 'Browser' } });
  const call = only(r.calls);
  assert.ok(!call.headers.get('authorization')?.includes('entra'), 'The Entra token must never reach Genius');
  for (const name of ['cookie', 'x-custom', 'user-agent', 'referer', 'origin'])
    assert.equal(call.headers.get(name), null, `${name} must not be sent to Genius`);
});

// ── GEN-3 ──────────────────────────────────────────────────────────────────────

test('GEN-3: /genius/web reaches genius.com/api with no token at all', async () => {
  for (const [path, upstream] of [
    ['/genius/web/search/artist?q=Wiley', '/api/search/artist?q=Wiley'],
    ['/genius/web/search/album?q=Boy%20in%20da%20Corner', '/api/search/album?q=Boy+in+da+Corner'],
    ['/genius/web/artists/7/albums?per_page=50&page=2', '/api/artists/7/albums?per_page=50&page=2'],
    ['/genius/web/albums/99', '/api/albums/99'],
  ] as const) {
    const r = rig();
    assert.equal((await r.send(path)).status, 200, path);
    const call = only(r.calls);
    assert.equal(call.url.href, `${GENIUS_WEB_ORIGIN}${upstream}`);
    assert.equal(call.headers.get('authorization'), null);
  }
});

// ── GEN-4 ──────────────────────────────────────────────────────────────────────

for (const path of [
  '/genius',
  '/genius/',
  '/genius/api',
  '/genius/api/',
  '/genius/api/account',
  '/genius/api/songs/abc',
  '/genius/api/songs/1/../../account',
  '/genius/api/songs/1%2F..%2F..%2Faccount',
  '/genius/api/search/artist',
  '/genius/web/search',
  '/genius/web/songs/1',
  '/genius/web/albums/1/tracks',
  '/genius/other/search',
]) {
  test(`GEN-4: ${path} is 404 and nothing is fetched`, async () => {
    const r = rig();
    const res = await r.send(path);
    assert.equal(res.status, 404);
    assert.equal(r.calls.length, 0);
  });
}

test('GEN-4: only GET is served', async () => {
  const r = rig();
  for (const method of ['POST', 'PUT', 'DELETE', 'HEAD']) {
    assert.equal((await r.send('/genius/api/search?q=x', { method })).status, 404, method);
  }
  assert.equal(r.calls.length, 0);
});

test('GEN-4: query parameters the app does not send are dropped', async () => {
  const r = rig();
  await r.send('/genius/api/search?q=x&access_token=theirs&text_format=html&page=1');
  assert.equal(only(r.calls).url.search, '?q=x&page=1');
});

// ── GEN-5 ──────────────────────────────────────────────────────────────────────

test('GEN-5: without a token /genius/api is 503 genius-unavailable and /genius/web still works', async () => {
  const r = rig({ token: null });
  const res = await r.send('/genius/api/search?q=x');
  assert.equal(res.status, 503);
  assert.deepEqual(bodyJson(res), { error: 'genius-unavailable' });
  assert.equal(r.calls.length, 0);
  assert.equal((await r.send('/genius/web/albums/1')).status, 200);
});

test('GEN-5: Cloudflare’s challenge page comes back as a status, never as the page', async () => {
  const r = rig({
    responder: () => reply(403, '<!DOCTYPE html><title>Genius</title>', { 'content-type': 'text/html' }),
  });
  const res = await r.send('/genius/web/search/artist?q=x');
  assert.equal(res.status, 502);
  assert.deepEqual(bodyJson(res), { error: 'genius-403' });
});

test('GEN-5: a 404 stays a 404; a 200 that is not JSON is refused', async () => {
  const missing = rig({ responder: () => reply(404, '{}', { 'content-type': 'application/json' }) });
  assert.equal((await missing.send('/genius/api/songs/1')).status, 404);
  const html = rig({ responder: () => reply(200, '<html>', { 'content-type': 'text/html' }) });
  const res = await html.send('/genius/api/songs/1');
  assert.equal(res.status, 502);
  assert.ok(!bodyText(res).includes('<html>'));
});

test('GEN-5: Genius out of reach is 502, and the log says so without the token', async () => {
  const r = rig({
    responder: () => {
      throw new Error(`connect failed for Bearer ${TOKEN}`);
    },
  });
  const res = await r.send('/genius/api/songs/1');
  assert.equal(res.status, 502);
  assert.ok(!r.logs.join('\n').includes(TOKEN));
  assert.ok(!bodyText(res).includes(TOKEN));
});

test('GEN-5: an unresolved Key Vault reference, or a blank, is no token', () => {
  assert.equal(geniusTokenFrom('@Microsoft.KeyVault(SecretUri=https://kv/secrets/genius-access-token)'), undefined);
  assert.equal(geniusTokenFrom('  '), undefined);
  assert.equal(geniusTokenFrom(undefined), undefined);
  assert.equal(geniusTokenFrom(' abc '), 'abc');
});

test('GEN-5: /genius is never the web app shell', async () => {
  const handler = createGatewayHandler({
    session: createStubSession().session,
    fetch: (() => {
      throw new Error('no fetch');
    }) as typeof fetch,
    verify: stubVerify().verify,
    staticFile: () => ({ body: new TextEncoder().encode('<html>'), type: 'text/html' }),
  });
  assert.equal((await handler(gatewayRequest('/genius/nothing'))).status, 404);
});
