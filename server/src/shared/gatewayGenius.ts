// Genius lookups for the web app, through the gateway: a browser cannot hold the Genius token, and Genius does
// not let a browser read its answers from another origin. gatewayHttp.ts routes to this. The web bridge
// (renderer/src/web/bridge/genius.ts) does what src/ipc/genius.ts does on the desktop, through these two doors:
//
//   GET /genius/api/<path>   https://api.genius.com/<path> with the gateway's GENIUS_ACCESS_TOKEN
//   GET /genius/web/<path>   https://genius.com/api/<path>, Genius's unofficial web API (no token)
//
// Both need a signed-in caller, and both open only the paths the app uses, with only the query parameters it
// sends. Nothing of the caller's goes to Genius: no token, cookie or agent. Genius's answer comes back as JSON
// when it is a 200; anything else is reported by status only.
//
// Not configured (no token): /genius/api answers 503 genius-unavailable; /genius/web still works.
import type { GatewayRequest, GatewayResponse } from './gatewayHttp';
import { callerOf, type WebRouteKit } from './gatewayWeb';

export const GENIUS_API_ORIGIN = 'https://api.genius.com';
export const GENIUS_WEB_ORIGIN = 'https://genius.com';
export const GENIUS_TIMEOUT_MS = 15_000;
export const MAX_GENIUS_BYTES = 2 * 1024 * 1024;

/** The paths each door opens, after its prefix. Exactly what src/ipc/genius.ts calls. */
const API_PATHS = [/^search$/, /^songs\/\d+$/, /^artists\/\d+$/];
const WEB_PATHS = [/^search\/artist$/, /^search\/album$/, /^artists\/\d+\/albums$/, /^albums\/\d+$/];
/** The query parameters the app sends; any other is dropped. */
const QUERY_PARAMS = ['q', 'per_page', 'page'];

/**
 * The gateway's Genius token, or undefined when it is not usable. An unresolved Key Vault reference (the secret
 * not loaded yet) reaches the app as the reference text itself: that is no token either.
 */
export function geniusTokenFrom(value: string | undefined): string | undefined {
  const token = value?.trim();
  return token && !token.startsWith('@Microsoft.KeyVault(') ? token : undefined;
}

/** `/genius/...`: `path` is the whole path, `query` is "" or "?...". */
export async function geniusRoute(
  req: GatewayRequest,
  path: string,
  query: string,
  kit: WebRouteKit,
  token: string | undefined
): Promise<GatewayResponse> {
  const notFound = kit.json(404, { error: 'not found' });
  const door = /^\/genius\/(api|web)\/(.+)$/.exec(path);
  if (!door || req.method !== 'GET') return notFound;
  const [, kind, rest] = door;
  if (!(kind === 'api' ? API_PATHS : WEB_PATHS).some((p) => p.test(rest))) return notFound;

  if (!(await callerOf(req, kit))) return kit.json(401, { error: 'sign-in required' });
  if (kind === 'api' && !token) return kit.json(503, { error: 'genius-unavailable' });

  const params = new URLSearchParams(query.replace(/^\?/, ''));
  const kept = new URLSearchParams();
  for (const name of QUERY_PARAMS) {
    const value = params.get(name);
    if (value !== null) kept.set(name, value);
  }
  const search = kept.size ? `?${kept}` : '';
  const target = kind === 'api' ? `${GENIUS_API_ORIGIN}/${rest}${search}` : `${GENIUS_WEB_ORIGIN}/api/${rest}${search}`;

  let upstream: Response;
  try {
    upstream = await kit.fetch(target, {
      redirect: 'manual',
      headers: { Accept: 'application/json', ...(kind === 'api' ? { Authorization: `Bearer ${token}` } : {}) },
      signal: AbortSignal.timeout(GENIUS_TIMEOUT_MS),
    });
  } catch {
    // The cause is not logged or returned: a fetch error can quote the request, token included.
    kit.log('[gateway] Genius could not be reached');
    return kit.json(502, { error: 'genius-unreachable' });
  }
  // Genius's own error pages are not passed on (Cloudflare's challenge page among them): the status says enough.
  if (upstream.status !== 200)
    return kit.json(upstream.status === 404 ? 404 : 502, { error: `genius-${upstream.status}` });
  const type = upstream.headers.get('content-type') ?? '';
  if (!/^application\/json/i.test(type)) return kit.json(502, { error: 'genius-not-json' });

  try {
    const body = new Uint8Array(await upstream.arrayBuffer());
    if (body.length > MAX_GENIUS_BYTES) return kit.json(502, { error: 'genius-too-large' });
    return {
      status: 200,
      headers: {
        'content-type': 'application/json',
        'cache-control': 'private, max-age=3600',
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'none'; sandbox",
      },
      body,
    };
  } catch {
    kit.log('[gateway] the Genius response broke off');
    return kit.json(502, { error: 'genius-unreachable' });
  }
}
