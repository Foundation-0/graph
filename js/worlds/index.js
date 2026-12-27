// The map. It is, of course, a graph: `at` places a world, `to` lists the lines leaving it.
export const ATLAS = [
  { id: 'dot', name: 'a dot', ground: '#ffd400', at: [-.97, -.1], to: ['hands', 'disguises', 'ripples', 'playground'] },
  { id: 'hands', name: 'hands', ground: '#ff5fa2', at: [-.66, -.72], to: ['walk', 'ripples'] },
  { id: 'disguises', name: 'disguises', ground: '#b79cff', at: [-.5, .62], to: ['tangle', 'ripples'] },
  { id: 'walk', name: 'walk', ground: '#00b8a9', at: [-.24, -.98], to: ['visits'] },
  { id: 'visits', name: 'visits', ground: '#ff5136', at: [.2, -.78], to: ['arrows'] },
  { id: 'ripples', name: 'ripples', ground: '#3f6bff', at: [-.46, -.1], to: ['trees'] },
  { id: 'trees', name: 'trees', ground: '#86d63f', at: [-.06, -.18], to: ['tangle', 'arrows'] },
  { id: 'tangle', name: 'tangle', ground: '#ff9326', at: [-.08, .5], to: ['paint'] },
  { id: 'paint', name: 'paint', ground: '#fff3e2', at: [.3, .94], to: ['sixes', 'pairs'] },
  { id: 'arrows', name: 'arrows', ground: '#7ed9ff', at: [.4, -.22], to: ['rivers', 'crowds'] },
  { id: 'pairs', name: 'pairs', ground: '#ffb0a3', at: [.42, .38], to: ['rivers'] },
  { id: 'rivers', name: 'rivers', ground: '#7a45e0', at: [.74, .1], to: ['crowds'] },
  { id: 'sixes', name: 'sixes', ground: '#a5f0c5', at: [.8, .88], to: [] },
  { id: 'crowds', name: 'crowds', ground: '#17131f', at: [.94, -.62], to: [] },
  { id: 'playground', name: 'your turn', ground: '#fffdf6', at: [-.94, .9], to: [] },
];
// Load every world, but never let a broken one take the others down.
export const worlds = {};
export async function load() {
  await Promise.all(ATLAS.map(async a => {
    try { const w = (await import(`./${a.id}.js`)).default; worlds[a.id] = Object.assign(w, { id: a.id, name: a.name }); w.pal = { ink: '#15110d', ground: a.ground, ...w.pal }; }
    catch (e) { console.error(`world "${a.id}" would not wake up:`, e); }
  }));
}
export const LINKS = ATLAS.flatMap(a => a.to.map(b => [a.id, b]));
