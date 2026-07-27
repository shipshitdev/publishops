import { NextResponse } from 'next/server';

type ProxyContext = {
  params: Promise<{ path: string[] }>;
};

function copyRequestHeaders(request: Request): Headers {
  const headers = new Headers();
  for (const name of ['content-type', 'cookie', 'origin', 'user-agent']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  return headers;
}

function copyResponseHeaders(source: Headers): Headers {
  const headers = new Headers();
  for (const name of ['content-type', 'location', 'cache-control']) {
    const value = source.get(name);
    if (value) headers.set(name, value);
  }

  const getSetCookie = (source as Headers & { getSetCookie?: () => string[] }).getSetCookie;
  const cookies = getSetCookie?.call(source) ?? [];
  if (cookies.length > 0) {
    for (const cookie of cookies) headers.append('set-cookie', cookie);
  } else {
    const cookie = source.get('set-cookie');
    if (cookie) headers.append('set-cookie', cookie);
  }
  return headers;
}

async function proxy(request: Request, context: ProxyContext) {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    return NextResponse.json(
      { error: 'RelayPress authentication is not connected' },
      { status: 503 },
    );
  }

  const { path } = await context.params;
  const incomingUrl = new URL(request.url);
  const target = new URL(`api/auth/${path.join('/')}`, `${apiUrl.replace(/\/$/, '')}/`);
  target.search = incomingUrl.search;

  const response = await fetch(target, {
    method: request.method,
    headers: copyRequestHeaders(request),
    body:
      request.method === 'GET' || request.method === 'HEAD'
        ? undefined
        : await request.arrayBuffer(),
    cache: 'no-store',
    redirect: 'manual',
  });

  return new NextResponse(response.body, {
    status: response.status,
    headers: copyResponseHeaders(response.headers),
  });
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
