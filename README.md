# Joshua Bumatay — Portfolio

A hand-built portfolio with a minimal, night-sky-adjacent design language: a
sparse ambient particle field, an interactive skills graph, and a restrained,
premium UI. Zero runtime dependencies — everything is vanilla JS, hand-rolled
canvas, and modern CSS.

## Architecture

```
index.html              Semantic page structure & content
src/
  main.js               Entry point — wires up the three modules below
  data/skills.js        Single source of truth for all skills, categories, links
  lib/
    starfield.js        Ambient background: sparse parallax particle field
    constellation.js    Interactive skills graph (seeded force layout on canvas)
    interactions.js     Nav, scrollspy, reveals, spotlight cards, copy-email
  styles/
    tokens.css          Design tokens (color, type scale, radii, motion)
    base.css            Reset + global foundations
    components.css      Nav, buttons, chips, cards, section headers
    sections.css        Hero, capabilities, work, about, contact
```

## Design notes

- **Skills are the centerpiece.** The graph renders from `data/skills.js`:
  nodes are technologies (sized and ringed by proficiency), edges are pairings
  actually used together. A seeded force simulation lays it out deterministically
  per aspect ratio. Skills flagged `minor` appear only in the cards, keeping the
  canvas to a curated core set. The skill cards below are the accessible ground
  truth and stay in sync with the canvas (hover a row → the node lights up).
- **Performance.** One rAF loop per canvas, paused when offscreen or the tab is
  hidden; glow sprites are pre-rendered; DPR capped at 2; scroll handlers are
  rAF-throttled and transform-only.
- **Accessibility.** Semantic landmarks, skip link, focus-visible styles,
  aria-pressed filters, and full `prefers-reduced-motion` support (static
  render, no loops).

## Develop

```sh
npm install
npm run dev      # local dev server
npm run build    # production build to dist/
```

## To do

- Drop a real `resume.pdf` into `public/` (the Résumé buttons link to `/resume.pdf`).
- Replace placeholder project/experience copy as new work ships.
