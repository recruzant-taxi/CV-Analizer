const MAX_PROMPT_CHARS = 62000;
const MAX_BODY_BYTES = 256 * 1024;
const GEMINI_DEFAULT_MODEL = 'gemini-3.5-flash-lite';

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers },
  });
}

function allowedOrigin(request, env) {
  const origin = request.headers.get('Origin');
  // Same-origin requests from some clients omit Origin. Browser cross-origin requests
  // are accepted only when APP_ORIGIN is explicitly configured.
  if (!origin) return true;
  if (!env.APP_ORIGIN) return false;
  return origin === env.APP_ORIGIN;
}

function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown';
}

// Best-effort per-isolate abuse guard. Configure Cloudflare Rate Limiting at the
// zone/account level for a globally consistent production limit.
const requestWindows = new Map();
function withinSoftLimit(ip) {
  const now = Date.now();
  const current = requestWindows.get(ip);
  if (!current || now - current.start >= 60_000) {
    requestWindows.set(ip, { start: now, count: 1 });
    if (requestWindows.size > 5000) requestWindows.clear();
    return true;
  }
  current.count += 1;
  return current.count <= 20;
}

async function analyze(request, env) {
  if (request.method !== 'POST') return json({ code: 'method_not_allowed', error: 'Use POST.' }, 405, { Allow: 'POST' });
  if (!allowedOrigin(request, env)) return json({ code: 'origin_not_allowed', error: 'Origin not allowed.' }, 403);
  if (!env.GEMINI_API_KEY) return json({ code: 'not_configured', error: 'Gemini service is not configured.' }, 503);
  if (!withinSoftLimit(clientIp(request))) return json({ code: 'rate_limited', error: 'Too many requests. Please wait one minute.' }, 429);

  const declaredLength = Number(request.headers.get('content-length') || 0);
  if (declaredLength > MAX_BODY_BYTES) return json({ code: 'prompt_too_large', error: 'Request is too large.' }, 413);

  let body;
  try { body = await request.json(); }
  catch { return json({ code: 'invalid_request', error: 'Request body must be valid JSON.' }, 400); }

  const prompt = typeof body?.prompt === 'string' ? body.prompt : '';
  if (!prompt.trim()) return json({ code: 'invalid_request', error: 'A prompt is required.' }, 400);
  if (prompt.length > MAX_PROMPT_CHARS) return json({ code: 'prompt_too_large', error: 'The CV or job description is too long.' }, 413);

  const model = (env.GEMINI_MODEL || GEMINI_DEFAULT_MODEL).trim();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
  let upstream;
  try {
    upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.2 },
      }),
    });
  } catch {
    return json({ code: 'upstream_unavailable', error: 'Gemini could not be reached. Please retry.' }, 502);
  }

  if (!upstream.ok) {
    let message = '';
    try { message = (await upstream.json())?.error?.message || ''; } catch {}
    const status = upstream.status === 429 ? 429 : (upstream.status === 400 || upstream.status === 401 || upstream.status === 403 ? 502 : 502);
    const code = upstream.status === 429 ? 'rate_limited' : (upstream.status === 400 || upstream.status === 401 || upstream.status === 403 ? 'bad_key' : 'upstream_error');
    return json({ code, error: `Gemini service error.${message ? ` ${message.slice(0, 180)}` : ''}` }, status);
  }

  let payload;
  try { payload = await upstream.json(); }
  catch { return json({ code: 'invalid_json', error: 'Gemini returned an unreadable response.' }, 502); }

  const text = payload?.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('') || '';
  if (!text) return json({ code: 'invalid_json', error: 'Gemini returned an empty response.' }, 502);
  try {
    const result = JSON.parse(text);
    if (!result || typeof result !== 'object' || Array.isArray(result)) throw new Error('Invalid response shape');
    return json({ result });
  } catch {
    return json({ code: 'invalid_json', error: 'Gemini returned invalid JSON. Please retry.' }, 502);
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/health') {
      if (request.method !== 'GET') return json({ error: 'Use GET.' }, 405, { Allow: 'GET' });
      return json({ configured: Boolean(env.GEMINI_API_KEY) });
    }
    if (url.pathname === '/api/analyze') return analyze(request, env);
    if (url.pathname.startsWith('/api/')) return json({ error: 'Not found.' }, 404);
    return env.ASSETS.fetch(request);
  },
};
