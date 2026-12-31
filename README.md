# a dot went for a walk

A playable introduction to graphs: dots, and the lines between them.

Nothing is explained before you have done it with your own finger. You untangle a cat, walk the bridges of Königsberg,
play a game that cannot end in a draw, and ring the **nope bell** when you think a puzzle is impossible. If you are right,
the game shows you why. Each idea gets its name only after you have had it.

```
npm start        # http://localhost:4321
```

No build step and no dependencies: `index.html`, one stylesheet, one font, and plain JavaScript modules on a canvas.
All pictures are drawn in code and all sounds are made in the browser. Mouse, touch and keyboard all work.

## What is inside

The map is itself a graph. Finishing rooms wakes up the worlds next door and floods them with colour.

| world | what you find out there |
|---|---|
| a dot | dots, lines, what counts as a graph |
| hands | how many lines a dot holds, and why the total is always even |
| disguises | the same graph in different poses, and as a quilt you can hear |
| walk | every line once |
| visits | every dot once, and why that is so much harder |
| ripples | steps, distance, shortest ways |
| trees | one piece without loops, and the weak points that hold things together |
| tangle | what can be drawn flat, and the only two reasons why something can't |
| paint | neighbours must differ: maps, sudoku, and why six paints always do |
| arrows | one-way lines, getting home again, before and after, who is important |
| pairs | matching things up, what gets in the way, and how many songs a dance needs |
| rivers | how much fits through |
| sixes | all friends, all strangers, and why complete chaos is impossible |
| crowds | small worlds, and why your friends have more friends |
| your turn | an empty page where any graph you draw can be asked questions |

**What is this about?** Every room of every world, and every room for two, has a question mark on its speech line. It
opens a card that says what to do, and once the room is solved, why it is so. The room waits meanwhile. Whoever is new
in a room is told what to do after a few seconds anyway, and again after a while without a touch.

**Two people, one screen.** Press the two dots at the top of the map, sit down next to each other, and play anything in
here together: a finger each on a phone or tablet, or the mouse for one and the arrow keys (with enter or space to
touch) for the other. Where a room allows it you can both hold something at the same time. In the others one hand moves
at a time, and the second one waits for its turn. There is also a **table for two**, with seven rooms that nobody can
play alone: lines that only hold while both of you hold on, bridges for two walkers, two who can only step at the same
moment, and doors that stay open as long as somebody stands on the plate. The other side of the table is for playing
**against each other**: undo the same knot faster, a way across or none, cut only your own colour, and thin ice. Whoever
wins gets a point, and who begins changes every round.

Nothing can be lost, and the dot keeps count. It is made of **ink**, and finding things out makes
more of it: three drops in every room (you got there · nobody showed you how · swiftly), and more for words, bells
and whole worlds. A full bottle tips over and something falls out: somebody else to walk as, something to leave behind,
something else to draw all the lines and dots with, other paper under the map, another voice. **Stickers** are for things
worth having done. Some say how. Some only hum.

**Steady, smooth, swift.** Getting through a room at all is steady, and worth one point. With few touches it is smooth: two
points. With hardly more touches than it needs it is swift: three points. The first time nobody mentions it. Whoever comes back to a
room sees the touches being counted, and how many are left for the best way. On the map the small dots over every world are
copper, silver or gold, and a world where every room is swift is known by heart. A worse walk never takes a point away. The
bottle keeps the whole list, under *rooms*.

**The dot at home.** The points bring parcels, and the parcels bring furniture: a cushion for the first room, then a stool,
a clock, a lamp, a bed. The little house at the top of the map leads there. Things come out of the shelf, and stand, hang and
lie wherever you put them. Touch them, and they do something, and the dot comes to try them. Whoever knows a whole world by
heart gets one more thing, and that one does at home what its world is about: hooks that shake hands and never count to an odd
number, a rug from one thread, a lantern with six corners in which there is always a triangle.

The **pointing hand** shows a next move, but not at once. It waits for three tries of your own, and after every time it has
helped, for three more. The three dots under it fill up as you try.

There is also a **page of the day**: one small puzzle, the same one for everybody, new at midnight. The hard part is
knowing when to stop, so you ring the bell when you think nobody can do better.

**Take it with you.** Press the bottle, then the suitcase. Everything the dot remembers (rooms, drops, words, bells, stickers, clothes)
fits in a link or in a small JSON file. Open it on another phone or laptop and carry on. Where somebody has been playing already, the two are
laid on top of each other and nothing is lost.

And after the ending there is a hole in the map.

<details><summary>what is down there (you may prefer to fall in yourself)</summary>

A second map that can not be drawn on paper: every dot has seven neighbours and there is always more room further out, so
the whole of it only fits on the page by getting smaller and smaller. It is the hyperbolic plane, cut in wood. Drag it. Seven
harder worlds live there:

| world | what you find out there |
|---|---|
| lamps | switches that touch their neighbours, and why every graph can be lit from the dark |
| chase | who gets caught, and what the runner needs to get away for ever |
| sand | piles that fall over, and the picture they leave |
| drum | what a graph sounds like, and two that sound the same |
| doors | puzzles as maps: every position is a dot, every move is a line |
| forever | graphs without an end |
| nobody knows | questions that are still open. the bell is silent |

To look without playing everything first: press the key on the map (*every door is open*), then the hole.
</details>

## Finding your way in the code

| | |
|---|---|
| `js/graph.js` | the mathematics, no drawing |
| `js/stage.js` | a graph you can touch |
| `js/ink.js`, `critter.js`, `letters.js`, `sound.js` | how it looks and sounds |
| `js/two.js` | two people at one screen: whose hand is whose, and whose turn it is |
| `js/duet/` | the table for two and its rooms. `boards.js`, `maths.js` and `rules.js`: what can be solved and what is fair, no drawing |
| `js/game.js`, `world.js`, `map.js`, `title.js`, `finale.js`, `words.js`, `save.js` | clock, rooms, map, beginning, end, cabinet of words, memory |
| `js/worlds/<id>.js` | one file per world, with helpers beside it |
| `js/home/` | the dot at home: what comes when (`things.js`), the pictures, the room |
| `js/mastery.js`, `par.js` | steady, smooth, swift: what a room is worth, and the measured numbers behind it |
| `js/score.js`, `stickers.js`, `looks.js` | what counts, what can be earned, what can be worn: plain lists, no drawing |
| `js/pens.js` | what lines and dots are drawn with: crayon, thread, vines, chains... |
| `js/feats.js`, `wardrobe.js`, `closet.js`, `pets.js`, `album-art.js`, `album.js` | news that travels to the stickers, the pictures, and the book they are kept in |
| `js/luggage.js`, `suitcase.js` | the memory, packed for a journey: how it is folded and laid on top of another one, and the page where that is done |
| `js/day.js`, `day-maths.js` | the page of the day |
| `js/deep/plane.js`, `map.js`, `fall.js`, `waken.js` | the second map: its geometry, itself, the way in, the end of it |
| `js/deep/<id>.js`, `cut.js` | the worlds down there, and the knife they are cut with |
| `docs/MAKING.md` | how to make a room, and the taste to make it with |

## Checking it

```
npm test                    # the mathematics, the board, the playground
npm run play                # plays every room with a real pointer, laptop and phone size (needs Playwright)
npm run play walk trees     # only these worlds
```

The font is [Shantell Sans](https://shantellsans.com) (SIL Open Font License, `fonts/OFL.txt`).
