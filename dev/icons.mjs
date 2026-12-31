import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const b = await chromium.launch(), svg = readFileSync('public/icon.svg', 'utf8');
for (const s of [192, 512]) { const p = await b.newPage({ viewport: { width: s, height: s } }); await p.setContent(`<style>body{margin:0}svg{display:block;width:${s}px}</style>${svg}`); await p.screenshot({ path: `public/icon-${s}.png` }); }
await b.close();
