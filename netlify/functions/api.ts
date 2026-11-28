import { handleApiRequest } from '../../src/server/apiCore.ts';

export default async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });
  }

  let parsedBody: unknown = undefined;
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    const rawText = await req.text();
    if (rawText.length > 1024 * 1024) {
      return Response.json({ error: 'Payload too large.' }, { status: 413 });
    }
    if (rawText.trim().length > 0) {
      try {
        parsedBody = JSON.parse(rawText);
      } catch {
        return Response.json({ error: 'Invalid JSON request body.' }, { status: 400 });
      }
    }
  }

  const url = new URL(req.url);
  const result = await handleApiRequest({
    method: req.method,
    path: url.pathname,
    body: parsedBody,
    authorization: req.headers.get('authorization') || undefined,
  });

  return Response.json(result.body, {
    status: result.status,
    headers: {
      'Cache-Control': 'no-store',
    },
  });
}
