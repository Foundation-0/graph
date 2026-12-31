// How few touches count as swift? Play every room as its playthrough does, count, and allow a little more. `node tools/par.js`, or `node tools/par.js walk lamps`.
// A room keeps the smaller of the old and the new number unless FRESH=1.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PAR } from '../js/par.js';
import { isGarden } from '../js/garden/index.js';

const root = new URL('..', import.meta.url), want = process.argv.slice(2), fresh = !!process.env.FRESH, seen = {};
const files = readdirSync(new URL('tests/play/', root)).filter(f => f.endsWith('.js') && !['lib.js', 'all.js', 'journey.js', 'playground.js', 'below.js', 'day.js', 'album.js', 'wardrobe-sheet.js', 'garden.js', 'mastery.js'].includes(f) && !isGarden(f.slice(0, -3)) /* nobody counts touches in the garden */ && (!want.length || want.includes(f.slice(0, -3))));
const run = f => new Promise(ok => { const p = spawn(process.execPath, [new URL('tests/play/' + f, root).pathname], { env: { ...process.env, TOUCHES: '1', JOBS: process.env.JOBS ?? '2' }, stdio: ['ignore', 'pipe', 'inherit'] }); let out = ''; p.stdout.on('data', d => { out += d; }); p.on('close', () => { for (const [, id, n, k] of out.matchAll(/touches (\w+)-(\d+) (\d+)/g)) ((seen[id] ??= {})[n] ??= []).push(+k); process.stdout.write(out.split('\n').filter(l => /FAIL/.test(l)).join('\n')); ok(); }); });
await Promise.all([0, 1].map(async () => { while (files.length) await run(files.shift()); }));
const now = JSON.parse(JSON.stringify(PAR)); // both screens have to manage it, so the larger count decides
for (const [id, R] of Object.entries(seen)) { const L = now[id] ??= []; for (const [n, ks] of Object.entries(R)) { const k = Math.max(...ks), par = Math.max(k + 1, Math.ceil(k * 1.25)); L[n - 1] = fresh || L[n - 1] == null ? par : Math.min(L[n - 1], par); } for (let i = 0; i < L.length; i++) L[i] ??= null; }
const text = readFileSync(new URL('js/par.js', root), 'utf8').split('export const PAR')[0]; writeFileSync(new URL('js/par.js', root), text + 'export const PAR = {\n' + Object.keys(now).sort().map(id => `  ${id}: [${now[id].map(x => x ?? 'null').join(', ')}],`).join('\n') + '\n};\n'); console.log(now);
