# Design the board background

The board behind every page is two layers, and both must cover any screen
shape, not just 16:10:

1. **The surface**: a seamless tile repeated across the whole window.
2. **The light**: a full-screen overlay of warm window light from the upper
   left, stretched over the whole window (no hard edges anywhere).

Keep light and texture separate. A tile with light baked in shows repeating
bright patches, and light drawn only inside the board shows a visible strip at
the board's edges on wide screens.

## 1. Surface tile → `assets/surfaces/board.webp` (replaces the kit tile)

2048 × 2048 px, WebP, opaque, **seamlessly tileable on all four edges**.
Paste-ready prompt:

> Seamless tileable texture, flat overhead view of a deep navy blue
> pinboard: dense pressed cork / felt surface with a fine soft grain, tiny
> scattered pinholes and faint scuffs, very subtle tonal variation between
> #1f3044 and #2a3e55. Completely even, shadowless lighting: no vignette,
> no gradient, no highlights, no light shafts, no objects. Matte, photographic,
> 1:1 scale texture photograph. Must repeat seamlessly left-right and
> top-bottom with no visible seams or repeating landmarks.

Acceptance: tile it 3 × 3 at 900 px per tile and look for seams or repeating
blotches; the average color should stay close to `#22344a` so live text and
paper props keep their contrast.

## 2. Window light → `assets/surfaces/window-light.webp` (new)

2880 × 1800 px (16:10), WebP **with transparency**. It is stretched to cover
the window with `background-size: cover`, so nothing important may sit at the
edges. Paste-ready prompt:

> Isolated light effect on a transparent background: warm late-afternoon
> sunlight entering from the upper left through a tall multi-pane window,
> casting two or three long soft diagonal light shafts across the frame at
> about 30 degrees, with faint blurred shadows of the window's mullions
> inside the brightest shaft. Light color warm cream (#fff1d6), brightest
> near the top-left corner and fading smoothly to fully transparent by the
> middle of the frame. Very soft edges, no hard lines, no dust, no lens
> flare, no objects, no surface texture. Only the light, on transparency.

Acceptance: over the navy tile the brightest point lifts the board by no more
than about 15%; the bottom and right edges of the image are fully
transparent, so a stretched or cropped version never shows a boundary.

## 3. Optional: walnut light → `assets/surfaces/lamp-light.webp`

Same as 2 but a warmer, more orange lamp glow (#ffc47a) pooling at the upper
left of the listening-room cabinet, fully transparent across the lower half.

## Wiring (for the build)

`src/styles/global.css` already lays the board tile on `body` and the light
on a fixed, full-window `body::after`. To use the art, replace the gradient
in `body[data-surface='board']::after` with:

```css
background: url('/assets/surfaces/window-light.webp') left top / cover no-repeat;
mix-blend-mode: screen;
```

Do the same for `body[data-surface='walnut']::after` with `lamp-light.webp`.
