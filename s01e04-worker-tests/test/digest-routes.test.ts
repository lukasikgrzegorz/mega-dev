import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app.js';
import type { DigestRow } from '../src/digest/types.js';

const night = '2026-10-28';
const at = '2026-10-28T23:00:02+01:00';
const alpha = { at, job: 'alpha-job', status: 'ok', owner: null };
const zebra = { at, job: 'zebra-job', status: 'fail', owner: 'lane-07', error: 'quota exceeded' };

let runsDir: string;

beforeEach(() => {
  runsDir = mkdtempSync(join(tmpdir(), 'rig-digest-'));
});

afterEach(() => {
  rmSync(runsDir, { recursive: true, force: true });
});

function writeLog(...lines: string[]) {
  writeFileSync(join(runsDir, `${night}.jsonl`), lines.join('\n'), 'utf8');
}

function requestRoutes() {
  const app = createApp({
    adapter: 'shim',
    installed: at,
    beatEverySeconds: 60,
    runsDir,
  });
  return Promise.all([app.request(`/digest/${night}`), app.request(`/api/digest/${night}`)]);
}

describe('digest routes', () => {
  it('serve the same jobs in sorted order', async () => {
    writeLog(JSON.stringify(zebra), JSON.stringify(alpha));
    const [page, api] = await requestRoutes();
    expect(page.status).toBe(200);
    expect(api.status).toBe(200);
    const html = await page.text();
    const rows = await api.json<DigestRow[]>();
    expect(rows.map((row) => row.job)).toEqual(['alpha-job', 'zebra-job']);
    expect(html).toContain('alpha-job');
    expect(html).toContain('zebra-job');
    expect(html.indexOf('alpha-job')).toBeLessThan(html.indexOf('zebra-job'));
  });

  it('return 404 when the night file does not exist', async () => {
    const [page, api] = await requestRoutes();
    expect(page.status).toBe(404);
    expect(api.status).toBe(404);
  });

  it('serve an empty night', async () => {
    writeLog();
    const [page, api] = await requestRoutes();
    expect(page.status).toBe(200);
    expect(api.status).toBe(200);
    expect(await page.text()).toContain('nothing ran');
    expect(await api.json()).toEqual([]);
  });

  it('keep valid rows when a line is malformed', async () => {
    writeLog(JSON.stringify(alpha), '{"job":', JSON.stringify(zebra));
    const [page, api] = await requestRoutes();
    expect(page.status).toBe(200);
    expect(api.status).toBe(200);
    const html = await page.text();
    expect(html).toContain('Malformed lines: 1');
    expect(html).toContain('alpha-job');
    expect(html).toContain('zebra-job');
    const rows = await api.json<DigestRow[]>();
    expect(rows.map((row) => row.job)).toEqual(['alpha-job', 'zebra-job']);
  });
});
