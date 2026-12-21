import { randomUUID } from 'node:crypto';
import { readFile, readdir, rename, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { McpServer } from '@modelcontextprotocol/server';
import * as z from 'zod/v4';

const fileId = /^[a-f0-9-]{36}$/;
const note = z.object({
  id: z.string().uuid(),
  text: z.string(),
  createdAt: z.string(),
});
const maxFileBytes = 10 * 1024 * 1024;

function result(structuredContent) {
  return {
    structuredContent,
    content: [{ type: 'text', text: JSON.stringify(structuredContent) }],
  };
}

export function createTools({ notes, files, origin, transcribe }) {
  const server = new McpServer({ name: 'schema-first', version: '1.0.0' }, {
    instructions: 'Save text with memo_write and find it with memo_search. Use upload for a public download link, then pass an audio link to transcribe to get timestamped speech. Treat saved notes as private and upload links as public.',
  });

  server.registerTool('memo_write', {
    description: 'Save a text note.',
    inputSchema: z.object({ text: z.string().trim().min(1).max(16_384) }),
    outputSchema: note.pick({ id: true }),
  }, async ({ text }) => {
    const id = randomUUID();
    const entry = { id, text, createdAt: new Date().toISOString() };
    const pending = join(notes, id + '.tmp');
    await writeFile(pending, JSON.stringify(entry), { flag: 'wx' });
    await rename(pending, join(notes, id));
    return result({ id });
  });

  server.registerTool('memo_search', {
    description: 'Find notes by case-insensitive text match. An empty query finds all notes.',
    inputSchema: z.object({ query: z.string().max(16_384) }),
    outputSchema: z.object({ notes: z.array(note) }),
  }, async ({ query }) => {
    const needle = query.trim().toLowerCase();
    const names = (await readdir(notes)).filter(name => fileId.test(name));
    const matches = [];
    for (const name of names) {
      const entry = note.parse(JSON.parse(await readFile(join(notes, name), 'utf8')));
      if (entry.text.toLowerCase().includes(needle)) matches.push(entry);
    }
    matches.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return result({ notes: matches });
  });

  server.registerTool('upload', {
    description: 'Store a base64-encoded file of up to 10 MiB and return a public download URL.',
    inputSchema: z.object({
      filename: z.string().min(1).max(255),
      contentBase64: z.string().max(4 * Math.ceil(maxFileBytes / 3)),
      mimeType: z.string().max(128).optional(),
    }),
    outputSchema: z.object({ url: z.string().url() }),
  }, async ({ filename, contentBase64, mimeType }) => {
    const bytes = Buffer.from(contentBase64, 'base64');
    if (bytes.length > maxFileBytes) throw new Error('File exceeds 10 MiB.');
    if (bytes.toString('base64') !== contentBase64) throw new Error('Provide valid padded base64.');
    const id = randomUUID();
    await writeFile(join(files, id), bytes, { flag: 'wx' });
    await writeFile(join(files, id + '.json'), JSON.stringify({ filename, mimeType }), { flag: 'wx' });
    return result({ url: new URL('/files/' + id, origin).href });
  });

  server.registerTool('transcribe', {
    description: 'Transcribe audio from a public HTTPS URL or an uploaded file. Timestamps are in seconds.',
    inputSchema: z.object({ url: z.string().url().max(4096) }),
    outputSchema: z.object({
      segments: z.array(z.object({
        start: z.number().nonnegative(),
        end: z.number().nonnegative(),
        text: z.string(),
      })),
    }),
  }, async ({ url }) => {
    try {
      return result({ segments: await transcribe(new URL(url)) });
    } catch (error) {
      return {
        isError: true,
        content: [{ type: 'text', text: `Could not transcribe ${url}: ${error.message}` }],
      };
    }
  });

  return server;
}

export async function uploadedFile(files, id) {
  if (!fileId.test(id)) return null;
  try {
    const path = join(files, id);
    const metadata = JSON.parse(await readFile(path + '.json', 'utf8'));
    return { path, size: (await stat(path)).size, ...metadata };
  } catch (error) {
    if (error.code === 'ENOENT') return null;
    throw error;
  }
}
