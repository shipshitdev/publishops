import { NextResponse } from 'next/server';

type ProxyContext = {
  params: Promise<{ path: string[] }>;
};

async function proxy(request: Request, context: ProxyContext) {
  const apiUrl = process.env.API_URL;
  if (!apiUrl) {
    return NextResponse.json({ error: 'PublishOps API is not connected' }, { status: 503 });
  }
  const { path } = await context.params;
  const incomingUrl = new URL(request.url);
  const target = new URL(path.join('/'), `${apiUrl.replace(/\/$/, '')}/`);
  target.search = incomingUrl.search;
  const headers = new Headers();
  for (const name of ['content-type', 'cookie', 'origin', 'user-agent']) {
    const value = request.headers.get(name);
    if (value) headers.set(name, value);
  }
  const response = await fetch(target, {
    method: request.method,
    headers,
    body: request.method === 'GET' || request.method === 'HEAD' ? undefined : await request.text(),
    cache: 'no-store',
  });
  return new NextResponse(response.body, {
    status: response.status,
    headers: { 'content-type': response.headers.get('content-type') ?? 'application/json' },
  });
}

export const GET = proxy;
export const POST = proxy;
export const PATCH = proxy;
export const DELETE = proxy;
