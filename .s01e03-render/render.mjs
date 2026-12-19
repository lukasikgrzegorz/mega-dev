import { build } from 'vite';
import { compile as compileSvelte } from 'svelte/compiler';
import { compile as compileSvx } from 'mdsvex';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

const root = fileURLToPath(new URL('../support-kb/', import.meta.url));
const css = new Map();
const id = '\0render-entry';
const output = await build({
  configFile: false,
  root,
  resolve: {
    alias: [
      { find: '#lib', replacement: path.join(root, 'src/lib') },
      { find: 'svelte/server', replacement: require.resolve('svelte/server') }, { find: 'svelte/internal/server', replacement: require.resolve('svelte/internal/server') },
    ],
  },
  ssr: { noExternal: true },
  build: { ssr: true, write: false, minify: false, rollupOptions: { input: id } },
  plugins: [{
    name: 'render-support-kb',
    resolveId(source) { if (source === id) return id; },
    load(source) {
      if (source !== id) return;
      return `
        import { render } from 'svelte/server';
        import Page, { metadata } from '/src/routes/kb/incidents/4471/follow-up/+page.svx';
        import Layout from '#lib/layouts/runbook.svelte';
        export const rendered = render(Layout, { props: {
          ...metadata, children: (payload) => Page(payload, {}),
        } });
      `;
    },
    async transform(source, filename) {
      if (!/\.(svelte|svx)$/.test(filename)) return;
      if (filename.endsWith('.svx')) source = (await compileSvx(source, { filename })).code;
      const result = compileSvelte(source, { filename, generate: 'server' });
      if (result.css) css.set(filename, result.css.code);
      return result.js.code;
    },
  }],
});
import fs from 'node:fs/promises';
const bundle = [output].flat().flatMap(result => result.output).find(chunk => chunk.type === 'chunk');
const temporary = new URL('./compiled.mjs', import.meta.url);
await fs.writeFile(temporary, bundle.code);
const { rendered } = await import(temporary);
const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">${rendered.head}<style>${[...css.values()].join('\n')}</style></head>
<body>${rendered.body}</body></html>
`;
for (const expected of ['<strong>412</strong>', '>379<', '>33<', 'reports read as a one-day move', 'DR-']) {
  if (!html.includes(expected)) throw new Error('Missing rendered content: ' + expected);
}
await fs.writeFile(path.join(root, '4471-follow-up.html'), html);

