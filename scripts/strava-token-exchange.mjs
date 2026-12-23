import http from 'node:http';

const port = Number(process.env.STRAVA_PORT ?? 8787);
const webOrigin = process.env.STRAVA_WEB_ORIGIN ?? 'http://localhost:8081';
const clientId = process.env.STRAVA_CLIENT_ID;
const clientSecret = process.env.STRAVA_CLIENT_SECRET;

function sendJson(response, status, payload) {
  response.writeHead(status, {
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Allow-Origin': webOrigin,
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(payload));
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      body += chunk;
      if (body.length > 16_000) reject(new Error('Request too large.'));
    });
    request.on('end', () => resolve(body));
    request.on('error', reject);
  });
}

const server = http.createServer(async (request, response) => {
  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {});
    return;
  }
  if (request.method !== 'POST' || request.url !== '/token') {
    sendJson(response, 404, { error: 'Not found.' });
    return;
  }
  if (!clientId || !clientSecret) {
    sendJson(response, 500, { error: 'STRAVA_CLIENT_ID and STRAVA_CLIENT_SECRET are required.' });
    return;
  }

  try {
    const body = JSON.parse(await readBody(request));
    const redirectUri = new URL(body.redirectUri);
    if (redirectUri.origin !== webOrigin) {
      sendJson(response, 400, { error: 'Invalid redirect URI.' });
      return;
    }
    if (typeof body.code !== 'string' || body.code.length === 0) {
      sendJson(response, 400, { error: 'Authorization code is required.' });
      return;
    }

    const tokenResponse = await fetch('https://www.strava.com/oauth/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ client_id: clientId, client_secret: clientSecret, code: body.code, grant_type: 'authorization_code' }),
    });
    const payload = await tokenResponse.json();
    sendJson(response, tokenResponse.status, payload);
  } catch {
    sendJson(response, 400, { error: 'Invalid token exchange request.' });
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Strava token exchange listening on http://127.0.0.1:${port}/token`);
});
