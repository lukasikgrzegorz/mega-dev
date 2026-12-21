import { createReadStream } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { createServer } from 'node:http';
import { join } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import {
  createMcpHandler, isLegacyRequest, WebStandardStreamableHTTPServerTransport,
} from '@modelcontextprotocol/server';
import { createTranscriber } from './audio.mjs';
import { createOAuth } from './oauth.mjs';
import { createTools, uploadedFile } from './tools.mjs';

const port = Number(process.env.MCP_PORT ?? 8765);
const local = new URL('http://127.0.0.1:' + port);
const publicUrl = new URL(process.env.MCP_ORIGIN ?? local.origin);
const origin = publicUrl.origin;
const secret = process.env.MCP_OWNER_SECRET ?? '';
if (secret.length < 24) throw new Error('Set MCP_OWNER_SECRET to a random secret of at least 24 characters.');
if (origin !== local.origin && publicUrl.protocol !== 'https:') throw new Error('Public origin must use HTTPS.');
const data = process.env.MCP_DATA_DIR ?? '.data';
const notes = join(data, 'notes');
const files = join(data, 'files');
const maxMcpBody = 14 * 1024 * 1024;
await Promise.all([mkdir(notes, { recursive: true }), mkdir(files, { recursive: true })]);
const modelPath = process.env.MCP_MODEL_DIR ?? '.data/models';
const transcribe = createTranscriber({ origin, files, modelPath });
const makeTools = () => createTools({ notes, files, origin, transcribe });
const handler = createMcpHandler(makeTools, {
  legacy: 'reject', responseMode: 'json', maxRequestBodySize: maxMcpBody,
});
const allowedRedirects = new Set((process.env.MCP_REDIRECT_ORIGINS ?? 'https://hq.mega.dev').split(','));
const oauth = createOAuth(origin, secret, allowedRedirects);
const plan = `<!doctype html><html lang="en"><meta charset="utf-8">
<title>Schema First MCP</title><h1>Schema First MCP</h1>
<ul>
  <li><code>memo_write</code> saves a note and returns its ID.</li>
  <li><code>memo_search</code> finds saved notes by text.</li>
  <li><code>upload</code> saves a file and returns a public download link.</li>
  <li><code>transcribe</code> reads audio from an HTTPS URL and returns text with timestamps.</li>
</ul>
<h2>Sign-in and access</h2>
<p>Connect an MCP client using OAuth. The server owner approves access using their passphrase.
Access lasts one hour and covers all four tools and the notes they can read.</p>
<h2>Data</h2>
<p>Notes and uploads stay on the host until the owner deletes them. Anyone with an upload link
can download that file. Audio from external links and transcripts are processed locally and
are not stored by the transcription tool. OAuth grants are kept in memory.</p></html>`;

async function route(request, url) {
  const path = url.pathname;
  if (path === '/mcp') {
    if (!oauth.authorized(request)) return oauth.reject();
    if (await isLegacyRequest(request.clone(), undefined, { maxRequestBodySize: maxMcpBody })) {
      if (request.method !== 'POST') return new Response(null, { status: 405 });
      const server = makeTools();
      const transport = new WebStandardStreamableHTTPServerTransport({
        sessionIdGenerator: undefined, enableJsonResponse: true, maxRequestBodySize: maxMcpBody,
      });
      try {
        await server.connect(transport);
        return await transport.handleRequest(request);
      } finally {
        await server.close();
      }
    }
    return handler.fetch(request);
  }
  if (request.method === 'GET' && path === '/plan') {
    return new Response(plan, { headers: { 'content-type': 'text/html; charset=utf-8' } });
  }
  if (['GET', 'HEAD'].includes(request.method) && path.startsWith('/files/')) {
    const file = await uploadedFile(files, path.slice('/files/'.length));
    if (!file) return new Response(null, { status: 404 });
    const filename = encodeURIComponent(file.filename.toWellFormed()).replace(/['()*]/g, character =>
      '%' + character.charCodeAt(0).toString(16));
    return new Response(request.method === 'HEAD' ? null : Readable.toWeb(createReadStream(file.path)), {
      headers: {
        'content-type': 'application/octet-stream',
        'content-length': String(file.size),
        'content-disposition': `attachment; filename*=UTF-8''${filename}`,
        'x-content-type-options': 'nosniff',
        'content-security-policy': "default-src 'none'; sandbox",
      },
    });
  }
  return await oauth.route(request, url) ?? new Response(null, { status: 404 });
}

async function receive(incoming, limit) {
  const chunks = [];
  let length = 0;
  for await (const chunk of incoming.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > limit) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

createServer(async (incoming, outgoing) => {
  const path = incoming.url?.split('?')[0];
  if (['/register', '/authorize', '/token', '/mcp'].includes(path)) {
    outgoing.once('finish', () => {
      console.log(new Date().toISOString(), incoming.method, path, outgoing.statusCode);
    });
  }
  const reply = (status) => {
    outgoing.writeHead(status, { connection: 'close' });
    outgoing.end();
  };
  try {
    const host = incoming.headers.host;
    if (![publicUrl.host, local.host].includes(host)) return reply(403);
    if (incoming.headers.origin && incoming.headers.origin !== origin) return reply(403);
    if (!incoming.url?.startsWith('/') || incoming.url.startsWith('//')) return reply(400);
    const url = new URL(incoming.url, origin);
    if (url.origin !== origin) return reply(400);
    const options = { method: incoming.method, headers: incoming.headers };
    if (!['GET', 'HEAD'].includes(incoming.method)) {
      if (url.pathname === '/mcp' && !oauth.authorized(new Request(url, options))) {
        const response = oauth.reject();
        outgoing.writeHead(response.status, { ...Object.fromEntries(response.headers), connection: 'close' });
        return outgoing.end();
      }
      options.body = await receive(incoming, url.pathname === '/mcp' ? maxMcpBody : 16 * 1024);
      if (!options.body) return reply(413);
    }
    const response = await route(new Request(url, options), url);
    outgoing.writeHead(response.status, Object.fromEntries(response.headers));
    if (response.body) await pipeline(Readable.fromWeb(response.body), outgoing);
    else outgoing.end();
  } catch (error) {
    if (outgoing.headersSent) outgoing.destroy();
    else reply(error instanceof SyntaxError ? 400 : 500);
  }
}).listen(port, '127.0.0.1', () => console.log(`Listening on ${local.origin}`));
