// Bridge between Cloudflare Workers Web Request/Response and Node-style (req, res) expected by api/app.js.

export async function runNodeHandler(request, handler) {
  const url = new URL(request.url);
  const headersObj = Object.create(null);
  for (const [k, v] of request.headers.entries()) {
    headersObj[k.toLowerCase()] = v;
  }
  const cfIp = request.headers.get('cf-connecting-ip') || '127.0.0.1';
  headersObj['x-forwarded-for'] = cfIp;

  const rawBody = request.method === 'GET' || request.method === 'HEAD'
    ? new Uint8Array(0)
    : new Uint8Array(await request.arrayBuffer());

  let consumed = false;
  const req = {
    method: request.method,
    url: url.pathname + url.search,
    headers: headersObj,
    socket: { remoteAddress: '127.0.0.1' },
    resume() { consumed = true; },
    async *[Symbol.asyncIterator]() {
      if (consumed) return;
      consumed = true;
      if (rawBody.byteLength > 0) {
        yield Buffer.from(rawBody);
      }
    },
  };

  const resHeaders = new Map();
  let statusCode = 200;
  const chunks = [];
  let ended = false;
  let resolveEnd;
  const done = new Promise((r) => { resolveEnd = r; });

  const setHeader = (name, value) => {
    resHeaders.set(String(name).toLowerCase(), value);
  };

  const res = {
    headersSent: false,
    setHeader,
    removeHeader(name) {
      resHeaders.delete(String(name).toLowerCase());
    },
    writeHead(status, hdrs = {}) {
      statusCode = status;
      this.headersSent = true;
      for (const [k, v] of Object.entries(hdrs)) {
        if (v !== undefined) setHeader(k, v);
      }
    },
    end(data) {
      if (data !== undefined && data !== null) {
        chunks.push(typeof data === 'string' ? Buffer.from(data, 'utf8') : Buffer.from(data));
      }
      this.headersSent = true;
      if (!ended) {
        ended = true;
        resolveEnd();
      }
    },
  };

  await handler(req, res);
  if (!ended) {
    await done;
  }

  const outHeaders = new Headers();
  for (const [k, v] of resHeaders.entries()) {
    if (k === 'content-length') continue;
    if (Array.isArray(v)) {
      for (const item of v) outHeaders.append(k, String(item));
    } else if (v !== undefined) {
      outHeaders.set(k, String(v));
    }
  }

  // Match Caddy edge security headers verbatim
  outHeaders.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  outHeaders.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  outHeaders.set('X-Robots-Tag', 'noindex, nofollow');

  const body = chunks.length ? Buffer.concat(chunks) : null;
  return new Response(statusCode === 204 ? null : body, {
    status: statusCode,
    headers: outHeaders,
  });
}
