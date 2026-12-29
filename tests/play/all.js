// Every playthrough, two worlds at a time. `npm run play`, or `npm run play dot walk`.
import { spawn } from 'node:child_process';
import { readdirSync } from 'node:fs';
const here = new URL('.', import.meta.url), want = process.argv.slice(2), todo = readdirSync(here).filter(f => f.endsWith('.js') && !['lib.js', 'all.js'].includes(f) && (!want.length || want.includes(f.slice(0, -3)))), bad = [];
const run = f => new Promise(ok => { const p = spawn(process.execPath, [new URL(f, here).pathname], { stdio: ['ignore', 'pipe', 'pipe'] }); let out = ''; p.stdout.on('data', d => { out += d; }); p.stderr.on('data', d => { out += d; }); p.on('close', code => { process.stdout.write(out); if (code) bad.push(f); ok(); }); });
await Promise.all([0, 1].map(async () => { while (todo.length) await run(todo.shift()); }));
console.log(bad.length ? `\nstuck in: ${bad.join(', ')}` : '\nevery room can be finished.'); process.exitCode = bad.length ? 1 : 0;
