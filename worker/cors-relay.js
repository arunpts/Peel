/**
 * Peel media relay — optional, for links whose host blocks browser downloads.
 *
 * Deploy with `npx wrangler deploy` from this folder, then set
 * VITE_MEDIA_PROXY=https://<worker>/?url={url} and rebuild the site.
 *
 * It streams a remote image/video through the Worker with permissive CORS.
 * Nothing is written to storage. Localhost and private-network targets are
 * blocked so the relay cannot be used to probe internal services.
 */

const MAX_BYTES = 150 * 1024 * 1024;

const PRIVATE_HOSTS = [
  /^localhost$/i,
  /\.localhost$/i,
  /\.local$/i,
  /\.internal$/i,
  /\.home\.arpa$/i,
];

function isPrivateIpv4(host) {
  const match = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!match) return false;
  const [a, b] = [Number(match[1]), Number(match[2])];
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19))
  );
}

function isPrivateHost(hostname) {
  const host = hostname.toLowerCase();
  if (PRIVATE_HOSTS.some((pattern) => pattern.test(host))) return true;
  if (isPrivateIpv4(host)) return true;
  if (host === '[::1]' || host === '::1') return true;
  if (host.startsWith('[fc') || host.startsWith('[fd')) return true;
  if (host.startsWith('[fe8') || host.startsWith('[fe9') || host.startsWith('[fea') || host.startsWith('[feb')) {
    return true;
  }
  return false;
}

function corsHeaders(origin) {
  return {
    'access-control-allow-origin': origin,
    'access-control-allow-methods': 'GET, HEAD, OPTIONS',
    'access-control-allow-headers': 'accept, content-type',
    'access-control-max-age': '86400',
    vary: 'Origin',
  };
}

function text(body, status, extra) {
  return new Response(body, {
    status,
    headers: { 'content-type': 'text/plain; charset=utf-8', ...extra },
  });
}

export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || '*';
    const cors = corsHeaders(allowedOrigin);

    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== 'GET' && request.method !== 'HEAD') {
      return text('Method not allowed', 405, cors);
    }

    const target = new URL(request.url).searchParams.get('url');
    let parsed;
    try {
      parsed = new URL(target ?? '');
    } catch {
      return text('Missing or invalid ?url=', 400, cors);
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return text('Only http(s) links are allowed', 400, cors);
    }
    if (isPrivateHost(parsed.hostname)) {
      return text('Private-network targets are not allowed', 403, cors);
    }
    if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
      return text('Only ports 80 and 443 are allowed', 403, cors);
    }

    let upstream;
    try {
      upstream = await fetch(parsed, {
        redirect: 'follow',
        headers: {
          'user-agent': 'Mozilla/5.0 (compatible; PeelStickerStudio/1.0; +https://example.com)',
          accept: 'image/*,video/*,*/*',
        },
      });
    } catch {
      return text('Could not fetch that link', 502, cors);
    }

    // Redirects can land on a private address even when the input looked public.
    try {
      if (isPrivateHost(new URL(upstream.url || parsed.href).hostname)) {
        return text('Private-network targets are not allowed', 403, cors);
      }
    } catch {
      // Ignore an unparseable final URL; the fetch already succeeded.
    }

    const headers = new Headers(cors);
    headers.set('content-type', upstream.headers.get('content-type') || 'application/octet-stream');
    headers.set('cache-control', 'no-store');
    headers.set('x-content-type-options', 'nosniff');
    const length = Number(upstream.headers.get('content-length') || 0);
    if (length > MAX_BYTES) {
      return text('That file is over 150 MB', 413, cors);
    }

    if (!upstream.body || request.method === 'HEAD') {
      return new Response(null, { status: upstream.status, headers });
    }

    let sent = 0;
    const body = upstream.body.pipeThrough(
      new TransformStream({
        transform(chunk, controller) {
          sent += chunk.byteLength;
          if (sent > MAX_BYTES) {
            controller.error(new Error('too large'));
            return;
          }
          controller.enqueue(chunk);
        },
      }),
    );

    return new Response(body, { status: upstream.status, headers });
  },
};
