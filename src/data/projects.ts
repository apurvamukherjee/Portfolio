export interface CaseStudy {
  problem: string;
  approach: string;
  impact: string;
}

/** Bookshelf grouping — which shelf a project sits on in the Projects section. */
export type ShelfCategory = "oss" | "games" | "apps" | "native" | "exp";

export const SHELF_ORDER: ShelfCategory[] = ["oss", "games", "apps", "native", "exp"];

export const SHELF_LABELS: Record<ShelfCategory, string> = {
  oss: "Open Source",
  games: "Multiplayer & Games",
  apps: "Offline-First Apps",
  native: "Native Apps",
  exp: "Early Experiments",
};

/** Directory-style name on each shelf group's label plate. */
export const SHELF_SLUGS: Record<ShelfCategory, string> = {
  oss: "open-source",
  games: "games",
  apps: "offline-first",
  native: "native",
  exp: "lab",
};

/** Which groups share a board. Eight books each, so both boards fit the page width with one cover turned out. */
export const SHELF_BOARDS: ShelfCategory[][] = [
  ["oss", "games", "native"],
  ["apps", "exp"],
];

/** First sentence of a project's description, as plain text. */
export function projectBlurb(project: Project): string {
  return project.description.replace(/<[^>]+>/g, "").split(/(?<=[.!?])\s/)[0];
}

export interface Project {
  name: string;
  description: string;
  /** When true, `description` is trusted HTML (author-authored) and rendered as-is instead of escaped text. */
  descriptionIsHtml?: boolean;
  tech: string[];
  status?: "Ongoing";
  openSource?: boolean;
  githubUrl?: string;
  liveUrl?: string;
  category: ShelfCategory;
  /** The project's own logo/icon, shown as a tinted background on its book spine. Omit to fall back to a flat category-color spine. */
  spineLogo?: string;
  /** 'app' = tall phone screenshots (shown uncropped in a phone-shaped frame); 'web' = landscape browser screenshots (cropped to fill). */
  variant?: "app" | "web";
  logoSrc?: string;
  images: string[];
  caseStudy?: CaseStudy;
}

export const projects: Project[] = [
  {
    name: "Monopolis",
    category: "games",
    spineLogo: "/assets/projects/logos/monopolis.svg",
    description:
      "Real-time multiplayer, Kolkata-themed property trading game for 2-8 players — no login, no database, no downloads. Pick a name, share a 6-character room code, and every roll, trade, and rent payment syncs live. Full Monopoly ruleset (houses/hotels with even-building enforcement, mortgages, bankruptcy with auto-liquidation) plus four host-toggleable <strong>chaos modes</strong>: Speed Round, Auction Mode, Double Rent Events, and Market Crash.",
    descriptionIsHtml: true,
    tech: ["React", "TypeScript", "Fastify", "Socket.io", "Zustand", "Tailwind CSS", "Three.js", "Zod"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/Monopolis",
    liveUrl: "https://monopolis-client.vercel.app/",
    caseStudy: {
      problem:
        "A full Monopoly ruleset — rent tiers, even-building house rules, mortgages, trades, bankruptcy — is a lot of interlocking state to keep consistent across 2-8 live players with zero tolerance for desync.",
      approach:
        "Server-authoritative game engine over Socket.io: clients only ever send intent (roll_dice, buy_property, ...) and render whatever the server broadcasts, never computing outcomes locally. Every socket handler validates against a Zod schema shared between server and client via a single @monopolis/shared package, so the two sides can't drift apart. A reconnect flow with a grace window survives a backgrounded mobile tab, and four chaos modes (Speed Round, Auction Mode, Double Rent Events, Market Crash) layer on as toggleable modifiers on top of the core rules engine.",
      impact:
        "A fully playable, signup-free Monopoly clone for up to 8 concurrent players with real-time sync, backed by 99 passing tests including full room-to-bankruptcy integration runs over real sockets.",
    },
    images: [
      "/assets/projects/monopolis/home.png",
      "/assets/projects/monopolis/lobby.png",
      "/assets/projects/monopolis/live-board.png",
      "/assets/projects/monopolis/trade-market.png",
    ],
  },
  {
    name: "AimForge",
    category: "games",
    spineLogo: "/assets/projects/logos/aimforge.svg",
    description:
      "First-person <strong>3D aim trainer</strong> that runs in the browser — five guns, five animated knives, four operators, five training modes and six themed maps. Every model, texture and sound is <strong>generated in code</strong>: no install, just click Deploy.",
    descriptionIsHtml: true,
    tech: ["Three.js", "JavaScript", "WebGL 2", "Web Audio API"],
    githubUrl: "https://github.com/apurvamukherjee/aim-forge",
    liveUrl: "https://apurvamukherjee.github.io/aim-forge/",
    caseStudy: {
      problem:
        "Aim trainers worth using are paid desktop downloads; browser ones are flat 2D dots that don't feel like a shooter.",
      approach:
        "Rebuilt my old 2D aim trainer as a full FPS in vanilla JS + Three.js with zero build step. Guns, knives, operators and all 6 maps are procedural meshes; every sound is synthesized with Web Audio. Each gun has its own recoil, spread, ADS and staged reload animation, sensitivity is CS-scale (cm/360), and the 5 modes (Gridshot, Reflex Flick, Smooth Tracking, Bot Duel, Free Range) share one arena layout so scores compare fairly across maps.",
      impact:
        "~4,000 lines of JS, zero model, texture or audio files, and a 66-second trailer rendered frame by frame from the real game with an original code-synthesized soundtrack — all of it served as a static site.",
    },
    images: [
      "/assets/projects/aimforge/menu.webp",
      "/assets/projects/aimforge/gridshot.webp",
      "/assets/projects/aimforge/bots.webp",
      "/assets/projects/aimforge/sniper-scope.webp",
      "/assets/projects/aimforge/map-neon.webp",
      "/assets/projects/aimforge/knife-butterfly.webp",
      "/assets/projects/aimforge/loadout.webp",
      "/assets/projects/aimforge/map-sunscorch.webp",
    ],
  },
  {
    name: "KeyStrike",
    category: "games",
    spineLogo: "/assets/projects/logos/keystrike.svg",
    description:
      "Browser typing-rhythm game — one word at a time, centered on screen, with a shrinking timer underneath. Every song is synthesized live via the Web Audio API, no audio files shipped. <strong>Battle mode</strong> pits up to 4 players in a real-time car race driven by typing speed, with a 2v2 <strong>team mode</strong> where teammates share one car, plus <strong>Duel Mode</strong> — a moonlit sword duel against a rival, solo against a 5-fighter CPU ladder or head-to-head in multiplayer, decided over best-of-3 rounds with its own victory screen.",
    descriptionIsHtml: true,
    tech: ["React 18", "TypeScript", "Vite", "Socket.IO", "Web Audio API", "PWA"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/KeyStrike-The-Battle-Begins",
    liveUrl: "https://key-strike-sigma.vercel.app/",
    caseStudy: {
      problem:
        "Syncing every keystroke of a 4-player typing race over the network would be both slow and unfair to players with worse latency — but the race still needs to feel live, and a 2v2 team mode needs a combined-progress win condition no single client can see on its own. Layering a whole second game mode (Duel) on top then means reusing that same judging engine for something that has to feel like combat, not a race.",
      approach:
        "Each client stays fully authoritative for its own run — the same local judging engine as solo play — with the server only relaying room membership, a synchronized start signal, and periodic progress snapshots. In team mode it sums both teammates' progress and declares the win itself once their combined total crosses the finish line; a client-generated session id lets a reconnecting client resume its seat after a refresh. Duel Mode reframes every clean word as a sword strike instead of race distance, reusing the same per-word judging against either a scripted CPU ladder (solo) or the existing socket relay (multiplayer), with matches decided over best-of-3 rounds.",
      impact:
        "A signup-free 4-player typing race with a car-track visualization, 2v2 team play, reconnect resilience, and a full sword-duel mode with its own solo ladder and best-of-3 multiplayer matches — all synthesized live in-browser with zero shipped audio files.",
    },
    images: [
      "/assets/projects/keystrike/25-duel-mode.png",
      "/assets/projects/keystrike/11-battle.png",
      "/assets/projects/keystrike/04-gameplay.png",
      "/assets/projects/keystrike/16-team-battle.png",
      "/assets/projects/keystrike/17-team-results.png",
    ],
  },
  {
    variant: "app",
    name: "Spency",
    category: "apps",
    spineLogo: "/assets/projects/logos/spency.png",
    description:
      "Budgeting app for people paid monthly. Tell it what's in the bank and what you want left at month end; every morning it gives you one number — <strong>what's safe to spend today</strong> — and Claude keeps it current by reading your payment screenshots over an <strong>MCP connector</strong>. Weekly envelopes, yearly-bill savings, payday-to-payday months and multiple bank accounts.",
    descriptionIsHtml: true,
    tech: ["Next.js", "React", "TypeScript", "Supabase", "TanStack Query", "Zustand", "Tailwind CSS", "MCP", "Zod"],
    status: "Ongoing",
    openSource: true,
    githubUrl: "https://github.com/apurvamukherjee/spency-pocket-wallet",
    liveUrl: "https://spency-pocket-wallet-1ioz.vercel.app/login",
    images: [
      "/assets/projects/spency/home.png",
      "/assets/projects/spency/inbox.png",
      "/assets/projects/spency/bills.png",
      "/assets/projects/spency/payday.png",
      "/assets/projects/spency/reconcile.png",
    ],
  },
  {
    variant: "app",
    name: "LearnMo",
    category: "apps",
    spineLogo: "/assets/projects/logos/learnmo.webp",
    description:
      "Minimal, mobile-first PWA for organizing what you're learning — by topic, with progress you can actually see. Write notes under the topic they belong to, mark each piece done, keep a running 'read next' queue, and watch every topic, entry, and note appear automatically on an <strong>interactive map</strong> you can drag, connect, and pinch-zoom. No accounts, no sync, no clutter — it lives on your phone and stays there.",
    descriptionIsHtml: true,
    tech: ["Svelte 5", "Vite", "@xyflow/svelte", "PWA"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/LearnMo",
    caseStudy: {
      problem:
        "Learning notes usually end up scattered across apps that force an account, a sync backend, or a desktop-first layout that's awkward to use one-handed on a phone.",
      approach:
        "Built as an installable, offline-first PWA with on-device storage only — no accounts, no server. Topics group entries with a live progress bar, a touch-sized rich-text editor (headings, lists, checklists, quotes, links) handles the writing, and every topic/entry/note is mirrored onto an @xyflow/svelte-powered map you can drag, connect, and zoom to see how your knowledge base fits together. Ready-made prompts let you draft content or a map layout in any AI chat and paste it straight back in.",
      impact:
        "A genuinely pocket-sized, zero-setup learning tracker that works fully offline and turns a flat notes list into a visual map of what you know.",
    },
    images: [
      "/assets/projects/learnmo/topics-list.png",
      "/assets/projects/learnmo/entry-editor.png",
      "/assets/projects/learnmo/topic-detail.png",
      "/assets/projects/learnmo/notes.png",
      "/assets/projects/learnmo/map.png",
      "/assets/projects/learnmo/settings.png",
    ],
  },
  {
    name: "Kiwami",
    category: "apps",
    spineLogo: "/assets/projects/logos/kiwami.webp",
    description:
      "Local-first calendar PWA that fuses full Month/Week/Day/Agenda views with a routine/streak engine and food-time adherence tracking — no account, no server, your data never leaves your device. The signature <strong>Ember Chain</strong> visualizes streaks as a chain of beads that glows amber when done and goes cold ash the day it's missed. Drag-to-create/move/resize on the time grid, a from-scratch recurrence engine backed by <strong>18 unit tests</strong>, and a genuinely offline-first installable PWA.",
    descriptionIsHtml: true,
    tech: ["React 19", "TypeScript", "Vite", "Ant Design", "Dexie", "Framer Motion", "PWA"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/Kiwami---The-Calender",
    liveUrl: "https://kiwami-kappa.vercel.app/",
    caseStudy: {
      problem:
        "Most calendar apps force an account and a server just to track recurring routines and habit streaks, and treat the Month/Week/Day views as an afterthought squeezed into a phone-sized card.",
      approach:
        "Built local-first on Dexie/IndexedDB with a from-scratch recurrence engine (daily, weekly with a weekday picker, monthly with fixed-day clamping, custom every-N-days/weeks) anchored so the cadence never drifts, covered by 18 unit tests for edge cases like month-end clamping and exclusion dates. Routines and food-time slots get their own visual language — the Ember Chain streak visualization and teal fork/knife food blocks — layered on full Month/Week/Day/Agenda views with drag-to-create/move/resize, collapsing cleanly to a Day+Agenda layout on mobile.",
      impact:
        "A genuinely offline-first calendar, verified end-to-end with the network disabled, that's built desktop-first rather than a phone card stretched wide — with zero backend and zero account required.",
    },
    images: [
      "/assets/projects/kiwami/month-dark.png",
      "/assets/projects/kiwami/routine-detail-dark.png",
      "/assets/projects/kiwami/agenda-dark.png",
    ],
  },
  {
    variant: "app",
    name: "LifeOS",
    category: "apps",
    spineLogo: "/assets/projects/logos/lifeos.svg",
    description:
      "Local-first personal-tracking PWA that fuses nine daily trackers — water, supplements, tasks, medication, food, gym, expenses, wishlist, and notes — behind one home screen instead of nine separate apps. A forgiving streak system with quiet 'freeze' days instead of hard resets, a weekly coaching summary, and a companion character that reflects your week back at you. Also ships as a native Android app via Capacitor, with optional Supabase sync layered on top of an offline-first IndexedDB core.",
    descriptionIsHtml: true,
    tech: ["React 19", "TypeScript", "Vite", "Tailwind CSS", "Dexie", "Supabase", "Capacitor"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/LifeOS-Plan-and-Build",
    caseStudy: {
      problem:
        "Tracking water, workouts, meds, food, money, and habits usually means juggling nine different single-purpose apps, none of which share a design language or talk to each other — and most demand an account before they'll even show a home screen.",
      approach:
        "Built local-first on Dexie/IndexedDB as the source of truth, with nine tracker modules sharing one streak engine, one design language, and one home screen instead of being bolted together as separate mini-apps. Streaks use a 'freeze' day instead of a hard reset so a missed day doesn't erase progress, a weekly job synthesizes an honest one-line coaching summary instead of a wall of charts, and a Capacitor wrapper produces a real installable Android build on top of the same web codebase, with Supabase sync as an optional layer rather than a requirement.",
      impact:
        "One offline-first app that replaces nine trackers, works fully without a network or an account, and still gets a native Android build and optional cross-device sync from the same core.",
    },
    images: [
      "/assets/projects/lifeos/home.png",
      "/assets/projects/lifeos/celebration.png",
      "/assets/projects/lifeos/gym.png",
      "/assets/projects/lifeos/wishlist.png",
    ],
  },
  {
    name: "Pixelpanic",
    category: "games",
    spineLogo: "/assets/projects/logos/pixelpanic.webp",
    description:
      "Real-time multiplayer drawing-and-guessing game for up to 12 players — no accounts, just a name and a room code. <strong>Live incremental stroke sync</strong> so everyone watches the picture happen stroke by stroke, time-decayed scoring with progressive hint reveals, team mode, round-robin tournaments, and seven host-toggleable <strong>chaos modes</strong> (Momentum, Bounty Round, Reverse Mode, Sabotage &amp; more).",
    descriptionIsHtml: true,
    tech: ["React", "TypeScript", "Fastify", "Socket.IO", "Zustand", "Tailwind CSS", "SQLite"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/PixelPanic",
    liveUrl: "https://pixelpanic.onrender.com/",
    caseStudy: {
      problem:
        "Real-time drawing-and-guessing sync for up to 12 concurrent players, with no accounts, needed to actually feel live rather than laggy.",
      approach:
        "Incremental stroke-delta broadcast over Socket.IO instead of full canvas snapshots, a time-decayed scoring engine with progressive hint reveals, and a 7-mode chaos-mode plugin layer on top of the core game loop, backed by Fastify + SQLite for lightweight room and session state.",
      impact:
        "A fully playable, signup-free party game with near-instant draw sync and replayable variety via chaos modes and round-robin tournaments.",
    },
    images: [
      "/assets/projects/Menu-PixelPanic.png",
      "/assets/projects/wordpicker-pixelpanic.png",
      "/assets/projects/paint-pixelpanic.png",
      "/assets/projects/correct-pixelpanic.png",
      "/assets/projects/ScoreBoard-PixelPanic.png",
    ],
  },
  {
    variant: "app",
    name: "Zenith",
    category: "apps",
    spineLogo: "/assets/projects/logos/zenith.webp",
    description:
      "Local-first personal tracker PWA — training, nutrition, sleep, hydration, study & bike fuel. Zero backend, data never leaves your device. XP leveling system, 84 achievement badges, 125-exercise library, social leaderboard via share codes.",
    tech: ["React 19", "TypeScript", "Ant Design", "Dexie", "Framer Motion"],
    status: "Ongoing",
    liveUrl: "https://zenith-own-the-peak.vercel.app/",
    caseStudy: {
      problem:
        "Fitness and habit trackers usually require an account and a backend, adding friction and privacy concerns for a tool meant for daily use.",
      approach:
        "Built local-first on Dexie/IndexedDB as the only persistence layer — zero backend, data never leaves the device — with an XP/leveling system, 84 achievement badges, a 125-exercise library, and a share-code based leaderboard so friends can compare progress with no server accounts.",
      impact:
        "A zero-backend PWA that works offline, keeps all health data on-device, and turns daily tracking into a habit-forming game loop.",
    },
    images: [
      "/assets/projects/zenith.jpeg",
      "/assets/projects/zenith1.jpeg",
      "/assets/projects/zenith3.jpeg",
    ],
  },
  {
    variant: "web",
    name: "Komodo",
    category: "oss",
    spineLogo: "/assets/projects/logos/komodo.webp",
    description:
      "A native macOS to-do list that collapses into a focus timer. Plan the day on a Board where time has temperature — Backlog, This week, Today — press Start, and the live task follows you as a <strong>Focus Panel</strong> or a 40 pt <strong>floating timer</strong> above every app and Space. Pomodoro sprints, breaks that breathe, a celebration on every Done, and quick add that reads estimates like <code>Write spec 45m</code>. No account, no server — everything lives in SQLite on your Mac.",
    descriptionIsHtml: true,
    tech: ["Swift 6", "SwiftUI", "AppKit", "SQLite", "GRDB", "Swift Testing", "XcodeGen"],
    status: "Ongoing",
    openSource: true,
    githubUrl: "https://github.com/apurvamukherjee/komordo-quicktasks",
    caseStudy: {
      problem:
        "Most to-do apps stop at the list: you plan a day, then lose the thread the moment you switch windows, and never learn how long anything actually took.",
      approach:
        "The list becomes the timer. One live task drives a Focus Panel docked to the screen edge or a floating pill above every app, and every session is timed against its estimate. The focus dial and odometer digits read wall-clock time instead of counting ticks, so they never drift, and a 30-second heartbeat means even a crash only counts time Komodo was really running. Core logic lives in a separate KomodoCore Swift package tested with Swift Testing, on Swift 6 strict concurrency, with its own Obsidian Spectrum design system — cursor spotlight, border beam, focus dial — that honours Reduce Motion throughout.",
      impact:
        "A keyboard-first Mac app with a command palette, global shortcuts, recurring tasks with stable IDs, reminders that fire with the app closed, and one-click zip backups with verified restores — all fully local.",
    },
    images: [
      "/assets/projects/komodo/board.webp",
      "/assets/projects/komodo/focus-states.webp",
      "/assets/projects/komodo/floating-timer.webp",
      "/assets/projects/komodo/inspector.webp",
      "/assets/projects/komodo/palette.webp",
      "/assets/projects/komodo/settings.webp",
    ],
  },
  {
    variant: "web",
    name: "Kettle UI",
    category: "oss",
    spineLogo: "/assets/projects/logos/kettle.webp",
    description:
      "A React component library with ink outlines, hard offset shadows and spring animations, shipped as a <strong>shadcn registry</strong>: <code>npx shadcn add @kettle/pill-button</code> copies the source, npm packages, colour tokens and keyframes into your project. 21 components, among them a toy-train hero scene, strummable guitar strings, a box of items you can fling, a swipe deck and a <strong>cursor lab</strong> with six custom cursors.",
    descriptionIsHtml: true,
    tech: ["React 19", "TypeScript", "Next.js", "Tailwind CSS v4", "Motion", "shadcn registry"],
    status: "Ongoing",
    openSource: true,
    githubUrl: "https://github.com/apurvamukherjee/kettle-ui",
    liveUrl: "https://kettle-ui.vercel.app/",
    caseStudy: {
      problem:
        "Most component libraries ship as a package you can't edit. Copy-paste kits leave you to wire up the colour tokens, keyframes and helper hooks each component depends on, so a pasted component often renders wrong.",
      approach:
        "Kettle UI is a shadcn registry. A build script lists every item with its npm and registry dependencies, and shadcn build turns that into one JSON file per item with the source inlined. Every item depends on a kettle-theme item that carries the CSS variables and keyframes, so a single add produces a component that renders correctly. Helper hooks like use-on-screen and use-fine-pointer come along automatically. Cursors and mouse dragging turn off on touch screens, and every loop respects prefers-reduced-motion.",
      impact:
        "21 components installable with one command each, or all at once with @kettle/kettle-all. The docs site and a motion gallery are built as a static Next.js export.",
    },
    images: [
      "/assets/projects/kettle/docs.webp",
      "/assets/projects/kettle/gallery.webp",
    ],
  },
  {
    variant: "web",
    name: "Visor",
    category: "oss",
    spineLogo: "/assets/projects/logos/visor.png",
    description:
      "Free, open-source Mac app that turns the MacBook notch into something you can use. Closed, it shows the album cover and a live visualizer; hover and it opens into <strong>Now Playing</strong> beside your week's calendar and reminders. Includes a <strong>vinyl mode</strong> with a tonearm that drops on play, a file <strong>shelf</strong> with AirDrop, notch-native volume and brightness HUDs, a lock/unlock padlock, battery, and a one-click camera mirror.",
    descriptionIsHtml: true,
    tech: ["Swift", "SwiftUI", "AppKit", "EventKit", "MediaRemote", "AVFoundation", "XcodeGen"],
    openSource: true,
    githubUrl: "https://github.com/apurvamukherjee/visor-mac-island",
    liveUrl: "https://apurvamukherjee.github.io/visor-mac-island/",
    caseStudy: {
      problem:
        "The notch is a dead black bar on every modern MacBook, while music controls, the calendar and the system HUDs all fight for space somewhere else on screen.",
      approach:
        "An always-on overlay welded to the notch that works with any app reporting to macOS Now Playing — including YouTube Music in a browser — or Apple Music and Spotify directly. It replaces the system volume, brightness and keyboard-backlight HUDs, parks dragged files on a shelf that survives restarts, and opens on hover or a two-finger scroll with a haptic tap. Non-notched displays get a floating island, and every permission is optional: skip one and only the feature that needs it stays off.",
      impact:
        "Shipped as a GPL-3.0 open-source app through 39 .dmg builds, a welcome tour that explains each permission before asking, and customisable accents, player buttons and shortcuts.",
    },
    images: [
      "/assets/projects/visor/home.webp",
      "/assets/projects/visor/tinted.webp",
      "/assets/projects/visor/closed.webp",
      "/assets/projects/visor/shelf.webp",
    ],
  },
  {
    variant: "app",
    name: "FitCart",
    category: "native",
    spineLogo: "/assets/projects/logos/fitcart.webp",
    description:
      "AI-powered meal planning app with Gemini 1.5 Flash chat interface. Generates personalized recipes & grocery lists respecting allergies and dietary preferences. Animated 5-step health profile, 52-week planner, nearby store map with custom bottom-sheet.",
    tech: [
      "React Native",
      "TypeScript",
      "Gemini 1.5 Flash",
      "react-native-maps",
    ],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee",
    images: [
      "/assets/projects/fitcart1.jpeg",
      "/assets/projects/fitcart2.jpeg",
      "/assets/projects/fitcart3.jpeg",
    ],
    caseStudy: {
      problem:
        "Meal planning that actually respects allergies and dietary preferences normally means manually cross-referencing recipes.",
      approach:
        "Integrated Gemini 1.5 Flash as a conversational meal-planning assistant, an animated 5-step health-profile onboarding flow, a 52-week planner, and a nearby-store map with a custom bottom-sheet.",
      impact:
        "Collapses meal planning and grocery discovery into a single chat-driven flow in a cross-platform React Native app.",
    },
  },
  {
    name: "Code Synth",
    category: "exp",
    spineLogo: "/assets/projects/logos/codesynth.webp",
    description:
      "Synthesis engine that converts code into real-time audio via Web Audio API with sub-10ms latency. Gemini-powered natural-language-to-music generation — describe a sound, get music.",
    tech: ["React", "Web Audio API", "Gemini API"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee",
    images: ["/assets/projects/code-synth.png"],
    caseStudy: {
      problem: "Turning code or plain text into audio isn't natively supported by any common tool.",
      approach:
        "Built a Web Audio API synthesis engine tuned for sub-10ms latency, paired with Gemini-powered natural-language-to-music generation — describe a sound, get music.",
      impact:
        "A working proof-of-concept bridging LLM prompting and real-time browser audio synthesis, with no native plugins.",
    },
  },
  {
    name: "Kimu",
    category: "exp",
    description:
      "Built a real-time chat application enabling seamless user communication.",
    tech: [],
    logoSrc: "/assets/projects/kimu/logo.png",
    spineLogo: "/assets/projects/kimu/logo.png",
    images: [
      "/assets/projects/kimu/chat-light.png",
      "/assets/projects/kimu/chat-dark.png",
      "/assets/projects/kimu/mobile-chat.png",
      "/assets/projects/kimu/features-light.png",
      "/assets/projects/kimu/login-light.png",
    ],
    githubUrl: "https://github.com/apurvamukherjee/Kimu-The_chatting_app",
    liveUrl: "https://chat-app-alpha-ivory-12.vercel.app/",
  },
  {
    name: "Gemini Clone",
    category: "exp",
    description:
      "Developed a web application replicating core features of the Gemini platform.",
    tech: [],
    logoSrc: "/assets/projects/gemini.png",
    spineLogo: "/assets/projects/gemini.png",
    images: ["/assets/projects/ss-gemini.png"],
    githubUrl: "https://github.com/apurvamukherjee/gemini-clone",
    liveUrl: "https://gemini-clone-eg27sqwhf-sameapurvas-projects.vercel.app/",
  },
];

/** Pinned first, as on GitHub; then the rest in their shelf order. The list view and the story's laptop screen both use it. */
export const PINNED_PROJECTS = ["Visor", "Zenith", "KeyStrike", "Pixelpanic", "Monopolis", "Kiwami"];
export const projectsInListOrder: Project[] = [
  ...PINNED_PROJECTS.flatMap((n) => projects.filter((p) => p.name === n)),
  ...projects.filter((p) => !PINNED_PROJECTS.includes(p.name)),
];
