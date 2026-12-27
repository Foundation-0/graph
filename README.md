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

## Finding your way in the code

| | |
|---|---|
| `js/graph.js` | the mathematics, no drawing |
| `js/stage.js` | a graph you can touch |
| `js/ink.js`, `critter.js`, `letters.js`, `sound.js` | how it looks and sounds |
| `js/game.js`, `world.js`, `map.js`, `title.js`, `finale.js`, `words.js`, `save.js` | clock, rooms, map, beginning, end, cabinet of words, memory |
| `js/worlds/<id>.js` | one file per world, with helpers beside it |
| `docs/MAKING.md` | how to make a room, and the taste to make it with |

## Checking it

```
npm test                    # the mathematics, the board, the playground
npm run play                # plays every room with a real pointer, laptop and phone size (needs Playwright)
npm run play walk trees     # only these worlds
```

The font is [Shantell Sans](https://shantellsans.com) (SIL Open Font License, `fonts/OFL.txt`).
