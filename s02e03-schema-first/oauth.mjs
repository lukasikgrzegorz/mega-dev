import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

const scope = 'mcp:tools';
const grantLifetime = 60 * 60;
const random = () => randomBytes(32).toString('base64url');
const sha256 = value => createHash('sha256').update(value).digest('base64url');
const json = (body, status = 200) =>
  Response.json(body, { status, headers: { 'cache-control': 'no-store' } });

function matches(a, b) {
  return timingSafeEqual(Buffer.from(sha256(a)), Buffer.from(sha256(b)));
}

function expiringRecords(limit) {
  const records = new Map();
  return {
    put(value, lifetime) {
      for (const [key, record] of records) {
        if (record.expires <= Date.now()) records.delete(key);
      }
      if (records.size >= limit) return null;
      const key = random();
      records.set(key, { ...value, expires: Date.now() + lifetime * 1000 });
      return key;
    },
    get(key) {
      const value = records.get(key);
      return value?.expires > Date.now() ? value : undefined;
    },
    delete: key => records.delete(key),
  };
}

export function createOAuth(origin, ownerSecret, redirectOrigins) {
  const resource = origin + '/mcp';
  const clients = expiringRecords(512);
  const approvals = expiringRecords(64);
  const codes = expiringRecords(64);
  const tokens = expiringRecords(64);
  const metadataPath = '/.well-known/oauth-protected-resource';
  const authorizationPath = '/.well-known/oauth-authorization-server';
  const failure = (error, status = 400) => json({ error }, status);

  function allowedRedirect(value) {
    try {
      const url = new URL(value);
      if (url.username || url.password || url.hash) return false;
      if (url.protocol === 'https:') return redirectOrigins.has(url.origin);
      return url.protocol === 'http:' && ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname);
    } catch {
      return false;
    }
  }

  function authorize(params) {
    const clientId = params.get('client_id');
    const redirect = params.get('redirect_uri');
    const requestedScope = params.get('scope') || scope;
    const challenge = params.get('code_challenge');
    if (!clients.get(clientId)?.redirects.includes(redirect) ||
        params.get('response_type') !== 'code' ||
        params.get('code_challenge_method') !== 'S256' ||
        !/^[\w-]{43}$/.test(challenge ?? '') ||
        (params.has('resource') && params.get('resource') !== resource) ||
        requestedScope !== scope) return failure('invalid_request');

    const id = approvals.put({ clientId, redirect, challenge, state: params.get('state') }, 300);
    if (!id) return failure('temporarily_unavailable', 503);
    const clientOrigin = new URL(redirect).origin;
    return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
      <title>Authorize Schema First</title><h1>Authorize Schema First</h1>
      <p>Allow <strong>${clientOrigin}</strong> to use the four MCP tools for one hour.</p>
      <form method="post" action="/authorize">
        <input type="hidden" name="approval" value="${id}">
        <label>Server owner passphrase <input name="secret" type="password" required></label>
        <button type="submit">Approve</button>
      </form></html>`, { headers: {
      'content-type': 'text/html; charset=utf-8',
      'cache-control': 'no-store',
      'referrer-policy': 'same-origin',
      'content-security-policy': `default-src 'none'; form-action 'self' ${clientOrigin}; frame-ancestors 'none'`,
    } });
  }

  return {
    authorized(request) {
      const header = request.headers.get('authorization') ?? '';
      return /^Bearer /i.test(header) && Boolean(tokens.get(header.slice(7)));
    },
    reject() {
      return new Response(null, { status: 401, headers: {
        'www-authenticate': `Bearer resource_metadata="${origin}${metadataPath}/mcp", scope="${scope}"`,
        'cache-control': 'no-store',
      } });
    },
    async route(request, url) {
      const path = url.pathname;
      const method = request.method;
      if (method === 'GET' && [metadataPath, metadataPath + '/mcp'].includes(path)) {
        return json({
          resource, authorization_servers: [origin], scopes_supported: [scope],
          bearer_methods_supported: ['header'], resource_documentation: origin + '/plan',
        });
      }
      if (method === 'GET' && path === authorizationPath) {
        return json({
          issuer: origin, authorization_endpoint: origin + '/authorize',
          token_endpoint: origin + '/token', registration_endpoint: origin + '/register',
          response_types_supported: ['code'], grant_types_supported: ['authorization_code'],
          token_endpoint_auth_methods_supported: ['none'], code_challenge_methods_supported: ['S256'],
          scopes_supported: [scope], authorization_response_iss_parameter_supported: true,
        });
      }
      if (method === 'POST' && path === '/register') {
        const client = await request.json();
        const redirects = client?.redirect_uris;
        if (!Array.isArray(redirects) || redirects.length < 1 || redirects.length > 4 ||
            !redirects.every(url => typeof url === 'string' && allowedRedirect(url))) {
          return failure('invalid_redirect_uri');
        }
        if (client.token_endpoint_auth_method && client.token_endpoint_auth_method !== 'none') {
          return failure('invalid_client_metadata');
        }
        const id = clients.put({ redirects }, 24 * 60 * 60);
        if (!id) return failure('temporarily_unavailable', 503);
        return json({
          client_id: id, redirect_uris: redirects, token_endpoint_auth_method: 'none',
          response_types: ['code'], grant_types: ['authorization_code'],
        }, 201);
      }
      if (method === 'GET' && path === '/authorize') return authorize(url.searchParams);
      if (method === 'POST' && path === '/authorize') {
        const fields = new URLSearchParams(await request.text());
        const id = fields.get('approval');
        const approval = approvals.get(id);
        if (!approval || request.headers.get('origin') !== origin ||
            !matches(fields.get('secret') ?? '', ownerSecret)) return failure('access_denied', 403);
        approvals.delete(id);
        const code = codes.put(approval, 120);
        if (!code) return failure('temporarily_unavailable', 503);
        const destination = new URL(approval.redirect);
        destination.searchParams.set('code', code);
        destination.searchParams.set('iss', origin);
        if (approval.state !== null) destination.searchParams.set('state', approval.state);
        return Response.redirect(destination, 303);
      }
      if (method === 'POST' && path === '/token') {
        const fields = new URLSearchParams(await request.text());
        const id = fields.get('code');
        const grant = codes.get(id);
        const verifier = fields.get('code_verifier') ?? '';
        if (fields.get('grant_type') !== 'authorization_code') return failure('unsupported_grant_type');
        if (!grant || grant.clientId !== fields.get('client_id') ||
            grant.redirect !== fields.get('redirect_uri') ||
            (fields.has('resource') && fields.get('resource') !== resource) ||
            !/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) ||
            !matches(sha256(verifier), grant.challenge)) return failure('invalid_grant');
        codes.delete(id);
        const token = tokens.put({}, grantLifetime);
        if (!token) return failure('temporarily_unavailable', 503);
        return json({ access_token: token, token_type: 'Bearer', expires_in: grantLifetime, scope });
      }
      return null;
    },
  };
}
