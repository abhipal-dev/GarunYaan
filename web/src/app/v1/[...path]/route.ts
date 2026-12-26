import { NextRequest } from 'next/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const FORWARDED_REQ_HEADERS = [
  'accept',
  'authorization',
  'content-type',
  'cookie',
  'origin',
  'referer',
  'user-agent',
  'x-forwarded-for',
];

const HOP_BY_HOP_RES_HEADERS = new Set([
  'connection',
  'content-encoding',
  'content-length',
  'keep-alive',
  'set-cookie',
  'transfer-encoding',
]);

function resolveBackendOrigin(): string {
  const raw = (process.env.BACKEND_INTERNAL_URL || process.env.BACKEND_INTERNAL_HOST || '')
    .trim()
    .replace(/\/$/, '');
  if (!raw) return 'http://127.0.0.1:4000';
  return raw.startsWith('http://') || raw.startsWith('https://') ? raw : `https://${raw}`;
}

type RouteContext = { params: Promise<{ path: string[] }> };

async function proxy(req: NextRequest, context: RouteContext): Promise<Response> {
  const { path } = await context.params;
  const targetUrl =
    resolveBackendOrigin() +
    '/v1/' +
    path.map((segment) => encodeURIComponent(segment)).join('/') +
    req.nextUrl.search;

  const headers = new Headers();
  for (const name of FORWARDED_REQ_HEADERS) {
    const value = req.headers.get(name);
    if (value) headers.set(name, value);
  }

  let body: ArrayBuffer | undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const rawBody = await req.arrayBuffer();
    if (rawBody.byteLength > 0) body = rawBody;
  }

  try {
    const upstream = await fetch(targetUrl, {
      method: req.method,
      headers,
      body,
      redirect: 'manual',
      cache: 'no-store',
      signal: AbortSignal.timeout(90_000),
    });

    const resHeaders = new Headers();
    upstream.headers.forEach((value, key) => {
      if (!HOP_BY_HOP_RES_HEADERS.has(key.toLowerCase())) {
        resHeaders.set(key, value);
      }
    });

    const setCookies =
      typeof upstream.headers.getSetCookie === 'function' ? upstream.headers.getSetCookie() : [];
    for (const cookie of setCookies) {
      resHeaders.append('set-cookie', cookie);
    }

    if (upstream.status === 204 || upstream.status === 304) {
      return new Response(null, { status: upstream.status, headers: resHeaders });
    }
    return new Response(upstream.body, { status: upstream.status, headers: resHeaders });
  } catch {
    return Response.json(
      { error: 'Tracking server is waking up or unreachable. Please retry in a moment.' },
      { status: 502 },
    );
  }
}

export const GET = proxy;
export const POST = proxy;
export const PUT = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
export const OPTIONS = proxy;
export const HEAD = proxy;
