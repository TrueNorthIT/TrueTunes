// The Sonos gateway: a thin Node process that fronts Sonos for the True Tunes desktop app and serves the
// True Tunes web app (its files, and the Function App under /fn, so a browser stays on one origin).
// Callers authenticate with an Entra ID token; the gateway holds the Sonos session.
//
// Runs on Azure App Service (Linux, Node 22): `node dist/gateway/main.js`, listening on PORT.
// All the logic is in shared/gatewayHttp.ts, gatewayWeb.ts, gatewayTts.ts and gatewayGenius.ts (HTTP) and shared/gatewayRelay.ts
// (WebSocket); this file only wires them to node:http and `ws`.
//
// Logs one line per request and per socket open/close. Never headers, query strings, bodies,
// tokens, tickets, the session or the id of an announcement link.
import http from 'node:http';
import path from 'node:path';
import type { Duplex } from 'node:stream';
import { WebSocket, WebSocketServer } from 'ws';
import { entraCheckFromEnv, verifyEntraToken } from '../shared/auth';
import { createSonosSession } from '../shared/sonosSession';
import { createGatewayHandler } from '../shared/gatewayHttp';
import {
  authoriseUpgrade,
  createPubSubRelay,
  createRelay,
  credentialFromHeaders,
  handleProtocols,
} from '../shared/gatewayRelay';
import { FUNCTIONS_ORIGIN } from '../shared/gatewayWeb';
import { createSpeech, ttsLogPath } from '../shared/gatewayTts';
import { geniusTokenFrom } from '../shared/gatewayGenius';
import {
  BodyTooLargeError,
  WS_SERVER_OPTIONS,
  adaptWs,
  createStaticFiles,
  readBodyCapped,
} from '../shared/gatewayNode';

/** The built web app: server/web beside dist/ in the deployed zip (WEB_ROOT overrides it for a local run). */
const WEB_ROOT = process.env['WEB_ROOT'] || path.join(__dirname, '..', '..', 'web');
const HEARTBEAT_MS = 30_000;
/** A handshake that hangs ends in the relay's 1011 path instead of leaving the client open. */
const HANDSHAKE_TIMEOUT_MS = 30_000;
const log = (line: string) => console.log(line);

const session = createSonosSession({
  fetch: (...args) => fetch(...args),
  username: process.env['SONOS_USERNAME'] ?? '',
  password: process.env['SONOS_PASSWORD'] ?? '',
});

/** A valid Entra ID token for this tenant and app is always required: no AUTH_ENFORCE pass-through. */
async function verify(authorization: string | undefined): Promise<{ oid: string } | null> {
  const token = /^Bearer\s+(\S+)$/i.exec(authorization ?? '')?.[1];
  const check = entraCheckFromEnv();
  if (!token || !check) return null;
  try {
    return { oid: await verifyEntraToken(token, check) };
  } catch {
    return null;
  }
}

const handler = createGatewayHandler({
  session,
  fetch: (...args) => fetch(...args),
  verify,
  log,
  staticFile: createStaticFiles(WEB_ROOT),
  // Azure Speech with the managed identity; undefined (POST /tts answers 503) where its settings are missing.
  speech: createSpeech({ fetch: (...args) => fetch(...args), env: process.env }),
  // A Key Vault reference (gateway.tf); /genius/api answers 503 until the secret is loaded.
  geniusToken: geniusTokenFrom(process.env['GENIUS_ACCESS_TOKEN']),
});

const relay = createRelay({
  session,
  fetch: (...args) => fetch(...args),
  // No `origin` option, so ws sends no Origin header.
  connectUpstream: (url, protocols) =>
    adaptWs(new WebSocket(url, protocols, { handshakeTimeout: HANDSHAKE_TIMEOUT_MS })),
  log,
});

const pubsubRelay = createPubSubRelay({
  fetch: (...args) => fetch(...args),
  functionsOrigin: FUNCTIONS_ORIGIN,
  connectUpstream: (url, protocols) =>
    adaptWs(new WebSocket(url, protocols, { handshakeTimeout: HANDSHAKE_TIMEOUT_MS })),
  log,
});

/** The path as it may be logged: no query string, and no announcement link id. */
const pathOf = (url: string | undefined) => ttsLogPath((url ?? '/').split('?')[0] ?? '/');

async function handleRequest(req: http.IncomingMessage, res: http.ServerResponse): Promise<void> {
  const started = Date.now();
  const path = pathOf(req.url);
  let status = 500;
  try {
    let body: Uint8Array;
    try {
      body = await readBodyCapped(req);
    } catch (err) {
      if (!(err instanceof BodyTooLargeError)) throw err;
      status = 413;
      res
        .writeHead(413, { 'Content-Type': 'application/json', Connection: 'close' })
        .end('{"error":"payload too large"}');
      return;
    }
    const out = await handler({
      method: req.method ?? 'GET',
      url: req.url ?? '/',
      headers: req.headers,
      ...(body.length ? { body } : {}),
    });
    status = out.status;
    res.writeHead(out.status, out.headers).end(out.body);
  } catch (err) {
    console.error(`[gateway] ${req.method} ${path} failed: ${err instanceof Error ? err.message : String(err)}`);
    status = 500;
    if (!res.headersSent) res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end('{"error":"internal"}');
  } finally {
    log(`[gateway] ${req.method} ${path} ${status} ${Date.now() - started}ms`);
  }
}

const server = http.createServer((req, res) => {
  void handleRequest(req, res);
});

// ── WebSocket upgrades: /sonos/ws and /pubsub/ws only ──
// A browser also offers its token as a `bearer.<token>` subprotocol; only the path's own protocol is ever selected.
// One server and one heartbeat cover both relays' client sockets.
const wss = new WebSocketServer({ noServer: true, handleProtocols, ...WS_SERVER_OPTIONS });
const alive = new WeakMap<WebSocket, boolean>();

function refuse(socket: Duplex, line: string) {
  socket.end(`${line}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
}

/** /pubsub/ws only: the credential for /api/connect (the token just verified) and the display name from the query. */
function acceptPubSub(req: http.IncomingMessage, ws: WebSocket): Promise<void> {
  const credential = credentialFromHeaders(req.headers) ?? '';
  let username = '';
  try {
    // Not a secret, but only the path is ever logged, never the query string.
    username = new URL(req.url ?? '/', 'http://gateway').searchParams.get('username') ?? '';
  } catch {
    /* a malformed request line: connect without a name */
  }
  return pubsubRelay.accept(adaptWs(ws), { credential, username });
}

async function handleUpgrade(req: http.IncomingMessage, socket: Duplex, head: Buffer): Promise<void> {
  socket.on('error', () => undefined);
  const route = pathOf(req.url);
  if (route !== '/sonos/ws' && route !== '/pubsub/ws') {
    log(`[gateway] upgrade ${route} 404`);
    return refuse(socket, 'HTTP/1.1 404 Not Found');
  }
  try {
    const caller = await authoriseUpgrade(req.headers, verify);
    if (!caller) {
      log(`[gateway] upgrade ${route} 401`);
      return refuse(socket, 'HTTP/1.1 401 Unauthorized');
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const opened = Date.now();
      alive.set(ws, true);
      ws.on('pong', () => alive.set(ws, true));
      ws.on('error', () => undefined); // the adapter's own error listener reports it to the relay
      ws.on('close', (code) => log(`[gateway] ws ${route} closed ${code} ${Date.now() - opened}ms oid=${caller.oid}`));
      log(`[gateway] ws ${route} open oid=${caller.oid}`);
      const accepted = route === '/sonos/ws' ? relay.accept(adaptWs(ws)) : acceptPubSub(req, ws);
      accepted.catch((err) => {
        console.error(`[gateway] relay failed: ${err instanceof Error ? err.message : String(err)}`);
        ws.close(1011, 'internal');
      });
    });
  } catch (err) {
    console.error(`[gateway] upgrade failed: ${err instanceof Error ? err.message : String(err)}`);
    refuse(socket, 'HTTP/1.1 500 Internal Server Error');
  }
}

server.on('upgrade', (req, socket, head) => {
  void handleUpgrade(req, socket, head);
});

// Ping every 30 s: drops clients that never pong, and keeps App Service's ~4 minute idle timeout at bay.
const heartbeat = setInterval(() => {
  for (const ws of wss.clients) {
    if (alive.get(ws) === false) {
      ws.terminate();
      continue;
    }
    alive.set(ws, false);
    ws.ping();
  }
}, HEARTBEAT_MS);
heartbeat.unref();

const port = Number(process.env['PORT'] ?? 8080);
server.listen(port, () => log(`[gateway] listening on ${port}`));

let stopping = false;
function shutdown(signal: string) {
  if (stopping) return;
  stopping = true;
  log(`[gateway] ${signal}: shutting down`);
  clearInterval(heartbeat);
  server.close();
  for (const ws of wss.clients) ws.close(1001, 'server shutting down');
  setTimeout(() => process.exit(0), 2000).unref();
  server.once('close', () => process.exit(0));
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

// A stray rejection must not take every relay down with it.
process.on('unhandledRejection', (err) =>
  console.error(`[gateway] unhandled rejection: ${err instanceof Error ? err.message : String(err)}`)
);
process.on('uncaughtException', (err) => console.error(`[gateway] uncaught exception: ${err.message}`));
