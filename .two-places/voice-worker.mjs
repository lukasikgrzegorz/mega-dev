import { readFile, writeFile } from 'node:fs/promises';

const endpoint = process.env.MEGA_VOICE_WORKER_URL;
const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
const log = [];
let id = 0;
async function rpc(method, params, notification = false) {
  const request = { jsonrpc: '2.0', method, params };
  if (!notification) request.id = ++id;
  const response = await fetch(endpoint, { method: 'POST', headers, body: JSON.stringify(request), signal: AbortSignal.timeout(20000) });
  if (!response.ok) throw new Error(method + ' HTTP ' + response.status);
  const session = response.headers.get('mcp-session-id');
  if (session) headers['mcp-session-id'] = session;
  if (notification) return;
  let message;
  if (response.headers.get('content-type').includes('text/event-stream')) {
    let text = '';
    const decoder = new TextDecoder();
    for await (const bytes of response.body) {
      text += decoder.decode(bytes, { stream: true });
      while (text.includes('\n')) {
        const index = text.indexOf('\n');
        const line = text.slice(0, index);
        text = text.slice(index + 1);
        if (!line.startsWith('data:')) continue;
        const candidate = JSON.parse(line.slice(5));
        if (candidate.id === request.id) {
          message = candidate;
          break;
        }
      }
      if (message) break;
    }
  } else {
    message = await response.json();
  }
  if (!message?.result) throw new Error(method + ' returned no result');
  return message.result;
}

async function call(name, args) {
  const reply = await rpc('tools/call', { name, arguments: args });
  const value = reply.structuredContent ?? JSON.parse(reply.content[0].text);
  log.push({ name, args: { ...args, ...(args.step && { step: '[masked]' }) }, reply: { ...value, ...(value.step && { step: '[masked]' }), ...(value.receipt && { receipt: '[masked]' }) } });
  await writeFile(new URL('voice-log.json', import.meta.url), JSON.stringify(log, null, 2));
  console.log(name + ' completed');
  if (reply.isError) throw new Error(name + ' rejected');
  return value;
}

try {
  const initialized = await rpc('initialize', { protocolVersion: '2025-03-26', capabilities: {}, clientInfo: { name: 'mega-voice-worker', version: '1' } });
  headers['mcp-protocol-version'] = initialized.protocolVersion;
  await rpc('notifications/initialized', undefined, true);
  let current = await call('transcribe', { url: 'https://hq.mega.dev/media/two-places/dispatch-1-028eeb49.mp3' });
  const notes = (await readFile(new URL('voice-notes.txt', import.meta.url), 'utf8')).trim().split(/\r?\n/);
  for (const note of notes) current = await call('memo_write', { text: note, step: current.step });
  current = await call('memo_search', { step: current.step });
  for (const note of notes) {
    const stamp = note.split(' ').at(-1);
    if (!current.notes.some(entry => entry.at === stamp && entry.stamps === 1 && entry.chars === note.length && note.startsWith(entry.text))) {
      throw new Error('Missing memo note at ' + stamp);
    }
  }
  current = await call('submit', { result: notes.join('\n'), skillVersion: '1', step: current.step });
  if (!current.receipt) throw new Error('Missing receipt');
  await writeFile(new URL('voice-result.json', import.meta.url), JSON.stringify(current, null, 2));
} catch (error) {
  console.error(error.message.replaceAll(endpoint, '[masked]'));
  process.exitCode = 1;
}
