# The Thurbeen logo family

Five logos, one drawing system: thurbeen, thurbox, thurcast, vega and thurstack. The Thurbeen
logo is the reference. [`lib/family.mjs`](../lib/family.mjs) draws all five; `npm run logos`
writes them to `brand/<name>/`, the folders beside this file. Each project keeps a copy of its
own set in its `brand/` folder.

## Rules

1. **One grid.** The canvas is 64 × 64. The mark fills 52 × 48, from 6 to 58 across and 7 to 55
   down.
2. **Three parts.** A head of 52 × 27 with corner 8 and a 2.5 line; a tree with a 1.8 line and
   round ends; three workers of 10 at 14, 32 and 50, with a 2.2 line, in green, amber and red.
   The product owns what is in the head and the shape of its workers, nothing else.
3. **One name.** Lower case, JetBrains Mono Bold, drawn as outlines so that it looks the same
   without the font. 34 high on the grid, 18 right of the mark, on the line at 44. "thur" in
   the text colour, the rest in red, then a cursor of 11 × 26.
4. **Colours.** The head and the workers are always filled with ink, so they stand on any
   ground. Only the tree, the name and a part that stands free change with the ground. A part
   that stands free takes the darker colour of the light ground, also while it moves; a lit
   worker keeps an ink ring on a light ground.

   | | Dark ground | Light ground |
   | --- | --- | --- |
   | Ink | `#1a080a` | `#1a080a` |
   | Red: head, tree, own part of the name | `#ff5c54` | `#c41a10` for the tree and the name |
   | Green: the idea, the first worker, the cursor | `#6eff6e` | `#19701d` where it stands free |
   | Amber: the second worker | `#ffb627` | `#ffb627` |
   | Text: "thur" | `#f5e6e0` | `#1a080a` |

5. **No plate.** On pages the mark stands free. Only `icon.svg`, for a tab or an app window,
   has a plate: ink, corner 14, the mark moved down by 1.
6. **Clear space.** The margin of the canvas, 6 of 64 on every side, stays empty.
7. **Smallest size.** The mark 24 pixels, the mark with name 20 pixels high. At 16 pixels only
   `icon.svg`.
8. **Movement.** One loop of 6 seconds. In about the first 1.6 seconds the idea of the product
   moves; from 2.0 to 3.4 seconds the workers light up in turn (for vega a pulse runs along
   each ray just before); the rest is still and equal to the still logo. Only opacity,
   position, size and the place of a dash change, in the file, without a script. With reduced
   motion nothing moves.

## Exceptions

- **vega** keeps the drawing it had: a free star, three rays and three diamonds placed around
  it. It has no head and no right-angled tree, so rule 2 gives way; it is brought to the
  height of the others (48 of 64), with the line weights, name, colours and movement of the
  rules.
- **thurstack** has a head of 45 × 21 with two cards behind it, inside the same 52 × 27. The
  two cards stand free and take the colour of the tree.

## What each product owns

| Product | In the head | Workers | What moves |
| --- | --- | --- | --- |
| thurbeen | `~/` and a cursor | squares | the cursor blinks |
| thurbox | `$` and a cursor | circles | the cursor blinks |
| thurcast | a cube | squares | the cube makes a quarter turn |
| vega | a free star | diamonds | the star twinkles and a pulse runs along each ray |
| thurstack | a play sign and a cursor, on a pile of cards | slabs | the cards lift and the cursor blinks |

## Files

The same names in every `brand/` folder.

| File | What |
| --- | --- |
| `mark-light.svg`, `mark-dark.svg` | The mark alone, still, for a light and a dark ground. |
| `mark-animated-light.svg`, `mark-animated-dark.svg` | The mark alone, moving. |
| `logo-light.svg`, `logo-dark.svg` | The mark with the name, still. |
| `logo-animated-light.svg`, `logo-animated-dark.svg` | The mark with the name, moving. |
| `mark-mono.svg` | One colour: it takes the colour of the text around it. |
| `icon.svg` | The mark on its plate, for a tab or an app window. |
| `icon.png` | 256 × 256, only where SVG cannot show. |

In a README, show the logo for the reader's ground and stillness:

```html
<picture>
  <source media="(prefers-reduced-motion: reduce) and (prefers-color-scheme: dark)" srcset="brand/logo-dark.svg">
  <source media="(prefers-reduced-motion: reduce)" srcset="brand/logo-light.svg">
  <source media="(prefers-color-scheme: dark)" srcset="brand/logo-animated-dark.svg">
  <img src="brand/logo-animated-light.svg" alt="thurbox" height="64">
</picture>
```
