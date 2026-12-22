<div align="center">

# Apurva Mukherjee — Portfolio

### `</Namaste();>`

A personal site that looks like a terminal and moves like a product. Black-and-red
hacker aesthetic, a live command palette, a Matrix-rain backdrop, and a project
gallery with real case studies behind it — no template, no theme picker, all custom.

[![React](https://img.shields.io/badge/React_19-TypeScript-149eca?logo=react&logoColor=white)](https://react.dev)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)](https://vitejs.dev)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?logo=tailwindcss&logoColor=white)](https://tailwindcss.com)
[![Framer Motion](https://img.shields.io/badge/Framer_Motion-animation-0055FF?logo=framer&logoColor=white)](https://www.framer.com/motion/)

**[apurva.space →](https://apurva.space)**

</div>

---

![The hero: an evidence board in a dark room](screenshots/hero.jpg)

Every section is built to feel like part of one machine instead of a stack of
landing-page blocks: the nav bar reads like import tags (`</Home>`, `</Projects>`),
and the hero is an evidence board of my whole story, lit by one bulb.

## Features

### A terminal that answers to a keyboard shortcut
- **Command palette** (`⌘K` / `Ctrl+K`) — fuzzy-search every nav link, copy the email
  address, open the résumé, or flip the theme without touching the mouse.
- **Theme toggle** — full dark/light palette swap, not just an inverted filter.
- **Keyboard-first navigation** throughout: focus states, escape-to-close, arrow-key
  list traversal in the palette.

### A library instead of a grid of links
- Every project is a **book on a shelf**. Hover a spine to turn its cover out, click
  the cover to open it: a **problem → approach → impact** case study, a screenshot
  carousel, the real tech stack and links to the live deploy and the repo.
- Six shelves read as one range, from **Mac apps** (Visor, SuperDock, Bezel, Komodo,
  Redora) and **browser tools** (Frost, Replica, Parley) to games, a mobile app,
  offline-first apps and the early experiments. Chips above the bookcase show one
  shelf at a time.
- Everything comes from one typed file, `src/data/projects.ts`, with no JSX per project.

### An evidence board for a hero
- A dark room, one swinging bulb, and a cork board with `APURVA` set huge on the wall
  behind it. A 2D drawing of me in a hoodie and headphones stands in front of it.
- A WANTED poster in the middle is the origin. Red string runs from it through the
  case file, KIIT, Mind Webs, India Mobile Congress and DriveBlaze to the MacBook,
  and from the MacBook out to all 24 projects, shelf by shelf. Every photo opens its book.
- Messy on purpose: photos of me taped on, stickers, stamps, a news clipping, coffee
  rings and red marker that draws itself in. Dust turns in the light, a moth circles
  the bulb, and the taped-on photos can be dragged about.
- Things to find: the bulb is a light switch, five bugs hide on the board, the sticky
  notes open the palette, the terminal and the music notch, there's noughts and
  crosses on a napkin, and I turn round if you poke me.
- Light to run: ambient motion pauses off screen, and devices with 4 cores or 4 GB or
  less get a calmer board. Laid out from `src/data/heroBoard.ts`.

### Built like a product, not a brochure
- **Live GitHub stats** pulled straight from the API — stars, top language, streaks —
  instead of hand-typed numbers that go stale.
- A scroll-spy nav bar, a floating "back to top," a floating résumé button, and a
  preloader that actually reflects load state.
- Fully responsive down to a real mobile menu, not a squeezed desktop layout.

### Fast on purpose
- Rare or heavy UI (the command palette, decorative extras) is **code-split** and
  loaded on demand instead of shipped in the critical bundle.
- The cursor-glow effect runs GPU-only — no layout thrash, no main-thread cost per
  frame.
- Respects `prefers-reduced-motion` everywhere animation shows up.

## A look around

| | |
|---|---|
| ![About](screenshots/about.png) | ![Skills](screenshots/skills.png) |
| ![Experience](screenshots/experience.png) | ![Leadership](screenshots/leadership.png) |

### The board and the library

![A walkthrough of the hero board and the library](screenshots/walkthrough.gif)

A longer cut is in [`screenshots/walkthrough.mp4`](screenshots/walkthrough.mp4).

| | |
|---|---|
| ![The library, with every project as a book](screenshots/library.jpg) | ![A book opened from the shelf](screenshots/library-book.jpg) |
| ![The hero evidence board](screenshots/hero.jpg) | ![Following the MacBook's strings out to every shelf](screenshots/hero-strings.jpg) |

## Stack

| Layer | Choice |
|---|---|
| UI | React 19 + TypeScript, Vite 8 |
| Styling | Tailwind CSS v4 (CSS-first config, zero `tailwind.config.js`) |
| Motion | Framer Motion — scroll reveals, hover tilt, page transitions |
| Icons | `react-icons` (Simple Icons + Tabler) — no emoji, no icon-font CDN |

## Structure

```
src/
  components/
    layout/     Navbar, mobile menu, footer, preloader, floating buttons
    shared/     Command palette, Matrix rain, cursor spotlight, tilt cards, ...
    sections/   One component per landing-page section (Hero, Skills, Projects, ...),
                with the hero board in heroboard/ and the bookshelf in bookshelf/
  data/         Site content as typed data — skills, projects, the hero board, experience, commands
  hooks/        useTheme, useReducedMotion, useScrollSpy, useMagnetic, ...
  lib/motion.ts Shared Framer Motion variants
public/
  assets/       Images, logos, project screenshots, résumé PDF
```

Everything on the page — skills, timeline, projects, leadership, social links — lives
in `src/data/*.ts` as plain typed objects. The components just render what's there.

## Run it locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # type-check + production build into dist/
npm run preview  # serve the production build locally
```

## Deployment

Pushing to `main` builds the site and publishes `dist/` to GitHub Pages via GitHub
Actions, served on a custom domain (`apurva.space`) through DNS-only `A`/`CNAME`
records — no proxy sitting in front of it.

---

<div align="center">Made by Apurva</div>
