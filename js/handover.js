// Out of the game and into somebody's hands: a link or a file. The suitcase and the shelf of levels both give things away like this.
// Says what became of the link: 'shared', 'copied', 'shown' (in a field in `into`, to copy by hand), or '' if whoever it was thought better of it.
export async function passLink(url, into) {
  if (navigator.share && matchMedia('(pointer: coarse)').matches) try { await navigator.share({ url }); return 'shared'; } catch (e) { if (e.name === 'AbortError') return ''; }
  try { await navigator.clipboard.writeText(url); return 'copied'; } catch { /* not allowed: show it instead */ }
  const t = document.createElement('input'); t.className = 'link'; t.readOnly = true; t.value = url; t.setAttribute('aria-label', 'the link'); into.querySelector('.link')?.remove(); into.prepend(t); t.focus(); t.select(); return 'shown';
}
export function passFile(text, name) { const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.href = url; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(url), 9e3); }
// Files are chosen through this. It is never seen itself.
export function picker(read) { const f = document.createElement('input'); f.type = 'file'; f.accept = '.json,application/json,text/plain'; f.hidden = true; f.onchange = () => { const x = f.files[0]; f.value = ''; if (x) read(x); }; return f; }
