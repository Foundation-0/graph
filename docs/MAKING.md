# How to make a world

A world is one file, `js/worlds/<id>.js`. It teaches one idea by letting someone *do* it, and only then says its name.
Read `js/worlds/dot.js` and `js/worlds/walk.js` first: they are the reference for taste, density and code.
Then read `js/stage.js` (the touchable graph), `js/ink.js`, `js/critter.js`, `js/graph.js` (the maths) and `js/world.js` (how rooms are run).

## Taste

- **Do, then name.** The player performs the idea with their hands. The word arrives afterwards, as a prize. Never open with a definition.
- **First principles.** Every rule must be *visible*: why it is true should be something you can watch. If you need a paragraph, invent a better picture.
- **Almost no words.** `g.say` lines: lower case, plain, warm, at most ~10 words, one idea. No jargon before it has been earned. No exclamation spam, no "great job!". Dry, kind, a bit odd. No emoji.
- **Trust the player.** They are clever. Do not over-explain; leave a gap for them to jump. Failing must be quick, funny and free.
- **Impossible is a prize.** The *nope* bell is the game's signature: some rooms cannot be solved, and the player says so by ringing it. Then the *proof is performed* on their own board, in 3 to 5 beats, each beat one short line and one visible event. It must really prove it. Rooms that *can* be solved may also have a bell with `truth: false`, so that a bell is never a giveaway.
- **Wild, whimsical, legible.** Miró, Klee, Niki de Saint Phalle, Yellow Submarine, cheap riso print, Soviet cartoon. Flat enormous shapes, odd creatures, absurd props. No gradients, no glow, no glass, no drop shadows, no neon-on-black. One strong ground colour. What matters is always the clearest thing on screen: backgrounds stay within a shade or two of the ground.
- **Everything answers touch.** Dots squash, lines ring. Sound is part of the explanation (rising notes for progress, a chord for symmetry).
- Vary the verb from room to room, and make each world *feel* physically different from the others. Do not make five versions of the same puzzle. Let the last room be the one people tell a friend about.

## Shape of a world

```js
export default {
  pal: { ground, ink?, shade: [2-3 near-ground tones], hues: [5 strong colours that all read on the ground] },  // ground is given in worlds/index.js
  scale: [0,2,4,7,9], root: 50,             // its musical mode
  backdrop(ctx, F, t, pal) {},              // F = {x,y,w,h}, the whole screen in units. Drawn every frame: cheap, flat, quiet. amp: 0 on giant blobs.
  face(ctx, t, pal) {},                     // its emblem on the map, inside a circle of radius ~80 at 0,0; iconic at 50px
  gift(ctx, r, t, feet) {},                       // what the hero wears after finishing. Hero: black circle radius r at 0,0, eyes at y≈-.15r, legs from y≈.7r to 1.55r. Drawn BEHIND the body.
                                            //   taken: dot = party hat (top), walk = red shoes. Yours is assigned in your brief; keep it to its own place so all fourteen can be worn at once.
                                            //   `WORN` in js/world.js says who is drawn over whom. Look at the full outfit before you settle.
  words: [{ id, word?, say, ground?, mini(ctx, t, pal) {} }],  // id unique in the game; word is spelled in graph-letters (a-z 0-9 ! ? . = + - '), short;
                                            //   say ≤ 12 plain words; mini = a looping living picture inside radius ~75 on paper white, t in seconds from 0
  rooms: [g => hooks, ...],                 // 4 to 7 rooms. Adding one between old ones? Tell `NEW` in js/save.js, or saved ticks shift
  bells: 1,                                 // how many rooms have nope.truth === true
};
```

`hooks`, all optional: `update(dt)`, `under(ctx,t)` (below the graph), `over(ctx,t)` (above), `down/move/up(p)` (return `true` to swallow the event), `key(k)`, `resize()`,
`hint()` → ghost moves `[{from, to?, hold?}]` of nodes / points / functions returning points (`hold: true`: press there and stay), showing *the next good move from the current state* (please do this well, it is the only help there is; the button waits for three tries, and after every hint for three more),
`nope: { truth, async proof(g) {}, after: {say, words}, tease }`.

Call `g.win({ say, words: ['id', ...] })` when solved. The board stays playable afterwards; the player presses the arrow to go on.
Words are caught by listing them in some room's win (or `nope.after`). Every word must be catchable.

Every room also has a note in `js/notes.js`: `[what to do, why it is so, a few words that only this room says]`. The first is one plain sentence and is said aloud to whoever is new, a few seconds after the room's own opening line (`js/why.js`). It must not give away that something is impossible. The second is two to four short sentences that are true, and can be read once the room is solved. While somebody reads, the room's clock stands still: `g.after`, `g.wait` and tweens go on when the card is shut. The third part ties the note to its room, so that nothing gets mixed up when rooms are moved: it stands in the source of that room and of no other in its world. For the rooms for two (`js/duet`) it is part of what the room says in its first seconds. `tests/notes.test.js` looks after all of that, and counts words.

A hint must be enough to get through: try the room by doing only what the hand shows, also after a mess. A hint that says "wait" costs the player three more tries.

## The board

`const S = g.newStage({...options})`, `S.node({u, v, ...})`, `S.edge(a, b, {...})`, `S.load(G.make.petersen(), {fit:'square', scale, node: i => ({}), edge: i => ({})})`.
Options and callbacks are documented at the top of `js/stage.js`. Callbacks: `on.tap(n)`, `on.tapEdge(e)`, `on.tapEmpty(p)`, `on.link(a,b)` (false refuses), `on.linked(e)`, `on.unlink(e)`,
`on.born(n,e)`, `on.cut(e)` (false refuses), `on.wasCut(e)`, `on.change()`, `on.move(n)`, `on.drop(n)`, `on.canWalk(e,from,to)`, `on.step(e,from,to)` (false refuses), `on.arrive(n,e)`, `on.stuck(from,to)`,
`on.drawEdge(ctx,e)` / `on.drawNode(ctx,n)` (return true if you drew it yourself).

Units: the play area is about 700 units on its short side, centred on 0,0, half-size `g.hw` × `g.hh`. It is **wide on a laptop and tall on a phone**; `g.tall` tells you which.
Place things with `u, v` in −1..1 (or `g.place(u,v)`), never with fixed numbers that only suit one shape. It must survive a resize (positions made from u,v do).
A dot smaller than r≈24 is hard to touch on a phone (one unit is about half a pixel there). Leave the bottom centre free: the `say` line lives below the play area.

Time: `g.tween(obj, {x: 1}, seconds, ease.out)`, `g.wait(s)`, `g.after(s, fn)`, all promises that quietly die when the room is left. Never use setTimeout. `g.t` is the clock. A property that does not exist yet starts at 0.
Heavy scenery: `g.film('name', fps, (ctx, t) => …)` redraws only so often and shows the last picture in between. A gliding tone: `g.sound.slide`.
Joy: `g.sparks(x,y,n,colors?)`, `g.shout('word')`, `S.pluck(e)`, `S.boop(n)`, `S.hop(n)`, `S.shake(n)`, `n.mood = 'calm|happy|sad|wow|sleep|dizzy|grr|love'`, `n.glyph`, `g.sound.note/pluck/pop/boing/no/snip/whoosh/bell/chord/tick`.

## Rules

- One file per world. **Do not edit the engine** (anything outside your own world files and playthrough); if you truly need something from it, work around it in your file and say so in your report. No dependencies, no build step, no image or sound files.
- Put mathematics in terms of `js/graph.js` and check the player's board with it; do not hard-code answers a function can compute. Puzzles must be verified solvable (or impossible) by computation in your playthrough or while designing.
- Accept *every* correct solution, not just the one you had in mind.
- Smooth at 60fps on a phone: for more than ~60 dots draw plain shapes yourself in `under`, not critters; build paths once per frame, no per-dot shadows or filters.
- Works by touch, mouse and keyboard (the Stage gives you keyboard for free if you use its nodes and callbacks).
- Works when the finger is taken away (a call, a system swipe, a palm). The Stage forgets what it held by itself. If your own `down` remembers something, give the room a `lost()` next to `up()`: put it back, and count nothing. Without `lost`, `up` is called as if the finger had been lifted.
- Works for two people at one screen (`js/two.js`). If the room leaves the touching to the Stage and has no `S.on.move`, both can hold something at once: remember who is held in `n.held`, not in a variable of your own. Any other room gets one hand at a time and needs nothing. If your own `down`, `move`, `up` or `S.on.move` remember nothing between one touch and the next, return `both: true`. `g.hand` is 0 or 1 while a touch is being handled. `HANDS=2 node tests/play/<id>.js` plays your rooms with two people taking turns.
- Whoever comes along can help in every room that has a Stage with lines (`js/company/along.js`). It reads `g.stage` anew for every picture, so there is nothing to do for it. If your lines are the secret of the room, or no lines at all, return `trick: false`. A trick shows what the animal lives by, and never what to do next.
- An animal to play with is a world in `js/company/<id>.js` with three rooms, and a line in `CREW`. Its habit goes into `js/company/maths.js`, and `tests/company.test.js` tries out whatever a room claims for always.
- Rooms only for two are in `js/duet/`. A world there is a guest: it is on no map, makes no ink, and `home` leads back to the table. `Walkers` are two heroes, each with its own person; `whose(p)` says which hand a finger at `p` belongs to; a hint may show two hands at once: `{from, to, k: 0, and: {from, to, k: 1}}`. Its board goes into `boards.js`, and `tests/duet.test.js` computes whether it can be solved. A game against each other goes into `against.js`: `game()` gives it turns, points and a rematch. Its rules go into `rules.js`, and `tests/versus.test.js` plays them to the end to see that nobody is given an advantage that does not change hands.
- Terse, readable modern JS like the reference worlds. Comments say why.

## Checking it

`tests/play/<id>.js` plays every room of your world with a real pointer, at laptop and phone size, through to the win: see `tests/play/walk.js`.
Run `SHOTS=/some/dir JOBS=1 ROOM=3 node tests/play/<id>.js`, and **look at the pictures** (before, middle, after, at both sizes). Add `play.shot('name')` mid-room and mid-proof.

`node tests/play/journey.js` walks from the title to the finale (map, waking neighbours, presents, words, Back, reload). Run it after touching the map, `world.js`, `save.js` or the title.

## Ink, stickers, looks

- **At home** (`js/home/`): `things.js` lists what there is, without drawing: `at(points, …)` comes with a number of points, `heart(world, …)` when every room of that world is swift. Points are never stored, but what has been unwrapped is (`seen: 'home:stool'`), and it stays. A new world needs a `heart` of its own (a test asks for it), and it should do what the world is about: `trophies.js`, `draw(c, t, q)`, with `q.n` how often it was touched and `q.a` how many seconds ago. The picture may only depend on those, so that the shelf can show it as well. What it promises (`say`) is checked in `tests/home.test.js` through `RULES`. Where things stand is in `save.home`, in the home's own measure, so it is the same place on every screen.
- **Ink** (`js/score.js`) is counted afresh from what the dot remembers: three drops a room (found it · nobody showed it · swift), words, bells, whole worlds, stickers. Twice as much under the paper. Nothing can be lost.
- **`tell(what, news)`** (`js/feats.js`) spreads the news; **stickers** (`js/stickers.js`) listen. Pictures in `js/album-art.js`.
- **Looks** (`js/looks.js`): who walks, what it has on its head, on its nose and in its hand, what is left behind, what lines and dots are drawn with, what the map is drawn on, what a note is made of. Each has a `by`, mostly an amount of ink. Pictures in `js/wardrobe.js`; hats, glasses and things to hold in `js/closet.js`, drawn in shares of the hero's radius. Hats sit where `CROWN` says the head of that costume ends. Glasses go wherever eyes were drawn: `eye()` notes them down, and a costume that draws its own eyes calls `saw()` for each (or once for a whole head, if there are ten). What the hero wears travels in `g.gifts` (`.who`, `.hat`, `.nose`, `.hand`, `.pet`), so anything that draws the hero draws all of it.
- **Pens** (`js/pens.js`) work inside `rope()` and `critter()`, so rooms get them for free. `rope()` with an outline (`line` and `edge`) and no `dash` is a line that can be drawn with another pen; everything else stays as it is. A pen never changes the colour, the width or the face: rooms say things with those. Lines wider than 11 are left alone by pens with a pattern, because arrows are written on them.

## Remembering

- `js/save.js` is all there is. Something new to remember goes into `tidy()`, which also decides what makes sense when it is read back.
- The same memory travels in the suitcase (`js/luggage.js`). Tell `merge()` what happens when two memories meet: it must lose nothing, and doing it twice must change nothing.

## Levels of one's own

- A level is a drawing (`encode()` in `playground-maths.js`) and a goal. The goals are in `js/worlds/levels.js`: what is asked, why it is so, which drawings suit it (`unfit`), whether it can be done (`know`), how few touches are neat (`par`). A goal has the name of the world it comes from, and wears its colours.
- To add one: an entry in `GOALS`, its cases in `unfit`, `know` and `par`, and a room in `js/worlds/level-rooms.js` that returns what every room returns. If it can be impossible, also a `PROOF`; then the bell hangs in all of its rooms, also where it can be done. `tests/levelrooms.test.js` follows the hand through every goal.
- They live in `save.made`. Links and files can be written by anybody: `tidy()` lets in only what makes sense, and a name is only ever set as text, never as HTML.
- Which level it is says `key()` in `js/save.js`: its `id` (where it comes from) together with its drawing and its question. Two on one shelf may have the same `id`, so look for them by `key`. When two memories are laid together, the same key is one level and everything else stays side by side: a level that was changed on one machine only is there twice afterwards, as it was and as it is. Nothing in a memory can say that somebody else's level is out of date, and there is no number of levels at which one is dropped: then it would matter who was laid together with whom first. What limits a memory is its weight (`MOST` in `js/luggage.js`, in bytes, written down without spaces). It is weighed the same way at every door: two memories that would be too heavy together are not laid together, one that has become too heavy by playing is not packed until a few levels are thrown away, and whatever is packed can be unpacked, as a link or as a file. A new way out has to go through `fold()` or `paper()`.
- `js/made.js` plays a level as a world with one room. What was reached in it is lent to the engine as `mine`, which is never written down, and goes back into the level when it is won.

## Between the worlds

- **The map** (`js/map.js`) fits itself to the screen: `at` in `worlds/index.js` is all a world needs. A world opens when a neighbour has two rooms done, and wakes up in front of the player the next time the map is seen.
- **The finale** (`js/finale.js`) begins by itself once every world is done, and the eye on the map plays it again. It flies out of the first dot's eye until only that dot is left, alone, as in room one. Then it is the player's move.
- **Addresses:** `#walk-3`, `#map`, `#playground`, `#mine` (the shelf), `#mine-abcd1-walk-…` (a level on it, by its whole `key()` in `js/save.js`, wherever it stands). `#take-…` and `#level-…` carry something, and are taken out of the address at once. A world opened from the map sits on top of it in the browser's history, so Back goes to the map.

## In the garden

Next to the map (`js/garden/`). It makes the game wider, not steeper: for whoever is done with the map and not yet ready for the hole, or simply likes to know why.

- **Not harder. Deeper.** Nothing that a player of the first four worlds could not do. No room is there to be difficult. It is there because somebody asked. If a room needs a clever move, make it smaller until it needs only looking.
- **The player asks.** Nobody is sent to the next room. A solved room offers two or three questions that somebody who has just done it might really have, in their words, and they pick one, or none. Every flower can be picked first.
- **Down to the ground.** A question that starts with why leads to a room *below*, with less in it than the one above. After two or three of them comes a seed. A seed is something you can see is true, like rows that are full or not. Before planting a new seed, see whether one of the old ones will do: that many flowers grow from few seeds is what the garden has to say.
- **What to write:** a bed in `BEDS`; a place for every room in `PLOT`; the questions in `ASKS`. `because` belongs to the questions that lead down, and is the answer in one line. Read from the seed up to the flower, those lines have to make one explanation. A question without `because` leads sideways or back up, or to a room on the paper map that has the same root. `tests/garden.test.js` checks that every room can be reached by asking, that every way down ends at a seed, and that no reason goes round in a circle.
- **The file** is a world like any other, with `signs`: one small picture for each room, `(ctx, t, pal) => {}`, inside a circle of radius ~100, which is how the room looks from outside. Seeds also have `truths`, one line each, said when somebody arrives at the bottom. Notes go into `js/notes.js` as usual.
- **Three drops:** found it, by yourself, and *you asked*. Nobody counts touches in there, so there is no `par`.

## Under the paper

After the first ending there is a hole in the map. It leads to a second map (`js/deep/`), drawn on a plane where seven triangles meet at every dot
(`plane.js` is the mathematics, `map.js` the place, `odd.js` what lies about in it). Its worlds are files like any other, `js/deep/<id>.js`, with these differences:

- **It is harder, darker, stranger.** Players have finished the paper map: they know degree, paths, trees, colouring, flow. Do not teach those again; use them. Ask bigger questions. At least one room per world should make somebody put the phone down and stare at the wall.
- **Cut, not printed.** The sheet is black and pictures are cut out of it: woodcut, linocut, scratchboard. Posada, Escher, Haeckel, Hilma af Klint, Bridget Riley, old star charts, alchemists' diagrams, Codex Seraphinianus. Bone-white marks with pointed ends, hatching, rays, scales, teeth, eyes; and one or two flat violent colours. Still no gradients, no glow, no blur, no shadows. Everything in `js/deep/cut.js`: `gouge, burst, hatch, relief, scales, teeth, gaze, groove, dusk`, and the colours `COAL BONE ASH SOOT SMOKE BLOOD BRASS VERDIGRIS LAPIS ROSE VIOLET LIME`.
- `pal: deepPal(ground, hues)` makes `g.pal.ink` BONE and strings carved (coal core, bone edge), so the Stage already looks right. `print()`, `text()` and `critter()` draw INK outlines unless told otherwise: pass `line: BONE` / `color: BONE`. Backgrounds stay within SOOT and SMOKE. Text on dark is BONE.
- Give `scale` and `root` something with a shadow in it (`[0,1,5,7,8]`, `[0,2,3,7,8]`, `[0,2,4,6,8,10]`; root 38 to 50).
- **`pet(ctx, r, t, { face, mood, walking })`** instead of `gift`: whoever follows the dot home from this world. Drawn at 0,0 inside radius r (feet at y = r), next to the hero, on both maps, on paper *and* on black: so solid colours, an INK outline, and a BONE or PAPER line outside that. `face` is 1 or -1. Those that can be had without going below are drawn the same way in `js/pets.js`, and are listed in `js/looks.js`.
- `nope.truth: null` is a question nobody has answered. The bell makes no sound.
- Every room needs a `par`: how few touches count as swift. It lives in `js/par.js`, which `node tools/par.js <id>` writes by playing the playthrough. So a playthrough should also be able to play well. The other two tiers follow from it (`js/mastery.js`): smooth is half as many touches again, and at least two more; steady is everything else. Only swift is remembered for good (it is the third mark): measure a number again and get a smaller one, and somebody's smooth may be steady again. A room without a number in `js/par.js` has no tiers and gives no points.
