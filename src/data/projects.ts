export interface CaseStudy {
  problem: string;
  approach: string;
  impact: string;
}

/** Bookshelf grouping — which shelf a project sits on in the Projects section. */
export type ShelfCategory = "mac" | "web" | "games" | "apps" | "native" | "exp";

export const SHELF_ORDER: ShelfCategory[] = ["mac", "web", "games", "native", "apps", "exp"];

export const SHELF_LABELS: Record<ShelfCategory, string> = {
  mac: "Mac Apps",
  web: "Browser & Web Tools",
  games: "Games",
  apps: "Offline-First Apps",
  native: "Mobile Apps",
  exp: "Early Experiments",
};

/** Directory-style name on each shelf group's label plate. */
export const SHELF_SLUGS: Record<ShelfCategory, string> = {
  mac: "mac",
  web: "web",
  games: "games",
  apps: "offline-first",
  native: "mobile",
  exp: "lab",
};

/** Which groups share a board. Seven to nine books each, so every board fits the page width with one cover turned out. */
export const SHELF_BOARDS: ShelfCategory[][] = [
  ["mac", "web"],
  ["games", "native"],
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
  /** What to write under a picture in the book, and what it shows for those who can't see it, by the picture's path. */
  captions?: Record<string, { text: string; alt: string }>;
  caseStudy?: CaseStudy;
}

export const projects: Project[] = [
  {
    variant: "web",
    name: "Visor",
    category: "mac",
    spineLogo: "/assets/projects/logos/visor.png",
    description:
      "Free, open-source Mac app that turns the MacBook notch into something you can use. Closed, it shows the album cover and a live visualizer; hover and it opens into <strong>Now Playing</strong> beside your week's calendar and reminders. Includes a <strong>vinyl mode</strong> with a tonearm that drops on play, a file <strong>shelf</strong> with AirDrop, notch-native volume and brightness HUDs, a lock/unlock padlock, battery, and a one-click camera mirror.",
    descriptionIsHtml: true,
    tech: ["Swift", "SwiftUI", "AppKit", "EventKit", "MediaRemote", "AVFoundation", "XcodeGen"],
    openSource: true,
    githubUrl: "https://github.com/apurvamukherjee/visor",
    liveUrl: "https://apurvamukherjee.github.io/visor/",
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
    variant: "web",
    name: "SuperDock",
    category: "mac",
    spineLogo: "/assets/projects/logos/superdock.webp",
    description:
      "Free, open-source companion bar for the Mac's Dock. It attaches to the real Dock, follows it as it grows and hides with it, and carries <strong>57 live widgets</strong> in up to four sizes: time, system, weather, media and more. The headline tiles show your <strong>Claude Code and Codex limits</strong> with reset countdowns, and a <strong>coding-agents board</strong> where Limo, the mascot, pops up when an agent finishes or needs you.",
    descriptionIsHtml: true,
    tech: ["Swift", "SwiftUI", "AppKit", "Accessibility API", "ScreenCaptureKit", "XcodeGen"],
    openSource: true,
    githubUrl: "https://github.com/apurvamukherjee/SuperDoc",
    caseStudy: {
      problem:
        "The good Dock add-ons are paid, and none of them show what a developer watches all day: how much AI usage is left and which coding agent is waiting for input.",
      approach:
        "A bar that lives beside the macOS Dock instead of replacing it. It sits in its own window-server space so it doesn't slide when you switch Spaces, reads the Dock's size and position through Accessibility, and builds every screen from one small design system: four bar styles (Liquid Glass, Frosted, Solid, Paper), one type scale, ten tile layouts and five shared states. Each widget is a type in a registry, and the services behind it only run while its tile is on screen.",
      impact:
        "57 widgets, universal on Apple silicon and Intel, MIT licensed, with no account, no analytics and no paid tier, shipped as DMG releases on GitHub.",
    },
    images: [
      "/assets/projects/superdock/bar.webp",
      "/assets/projects/superdock/styles.webp",
      "/assets/projects/superdock/settings.webp",
      "/assets/projects/superdock/limo.webp",
    ],
  },
  {
    variant: "web",
    name: "Bezel",
    category: "mac",
    spineLogo: "/assets/projects/logos/bezel.webp",
    description:
      "A Mac menu-bar app that turns the trackpad's edges into controls. <strong>Slide</strong> the right edge for volume, the left for brightness, the top for the keyboard light and the bottom for the next track. In some apps the top edge does the app's own job instead, like tabs in a browser or zoom in Figma. <strong>Double-tap</strong> a corner for mute, Mission Control, another sound output or anything else you pick. Optional extras snap a window with a swipe on its title bar, and switch apps from the bottom edge. It idles at <strong>0.0% CPU and 11 MB</strong> of memory.",
    descriptionIsHtml: true,
    tech: ["Swift", "AppKit", "SwiftUI", "Core Animation", "MultitouchSupport", "DDC/CI", "Swift Testing"],
    openSource: true,
    githubUrl: "https://github.com/apurvamukherjee/bezel",
    caseStudy: {
      problem:
        "Volume, brightness and the keyboard light sit behind keys or menu-bar clicks, while the trackpad's edges, the part your fingers already rest on, do nothing.",
      approach:
        "Raw touches come from the private MultitouchSupport framework, looked up at run time so a macOS change fails softly. A pure-Swift core holds the edge and swipe recognizers, a step mapper with a dead band, a 1-Euro filter and DDC/CI framing for external monitors, all unit tested. Only deliberate slides count: a slide has to start inside the edge band and run along it. Volume, brightness and the keyboard light go through the same keys the keyboard sends, so macOS shows its own HUD, with a haptic tick on each step. Volume and brightness give a firmer bump at either end.",
      impact:
        "No timers and no polling, so nothing runs between touches. A finger away from the edges costs about 5 ns per frame, benchmarked in CI on every push. Free and MIT licensed, with no network code, shipped as DMG releases on GitHub.",
    },
    // The first one is also the book's cover, which crops the sides: its words are the only ones that still fit.
    images: [
      "/assets/projects/bezel/next-track.webp",
      "/assets/projects/bezel/volume.webp",
      "/assets/projects/bezel/keyboard-light.webp",
      "/assets/projects/bezel/keyboard-close-up.webp",
      "/assets/projects/bezel/brightness.webp",
      "/assets/projects/bezel/edges.webp",
      "/assets/projects/bezel/settings.webp",
    ],
    captions: {
      "/assets/projects/bezel/next-track.webp": {
        text: "bottom edge: skip the song.",
        alt: "Next track: a swipe along the trackpad's bottom edge changes the song",
      },
      "/assets/projects/bezel/volume.webp": {
        text: "right edge: turn it up.",
        alt: "Volume: a slide up the trackpad's right edge turns the music up",
      },
      "/assets/projects/bezel/keyboard-light.webp": {
        text: "top edge: lights off, keep typing.",
        alt: "Keyboard light: a slide along the trackpad's top edge lights the keys",
      },
      "/assets/projects/bezel/keyboard-close-up.webp": {
        text: "up close: the keys wake up.",
        alt: "Close-up of the keys lighting up as a finger slides along the top edge",
      },
      "/assets/projects/bezel/brightness.webp": {
        text: "left edge: brighten any screen.",
        alt: "Brightness: a slide up the trackpad's left edge brightens the screen",
      },
      "/assets/projects/bezel/edges.webp": {
        text: "the top edge follows your app.",
        alt: "The trackpad's top edge marked tabs, zoom and seek, with brightness on the left and volume on the right",
      },
      "/assets/projects/bezel/settings.webp": {
        text: "settings: your trackpad, live.",
        alt: "Bezel's settings, with a live drawing of the trackpad's edges and corners",
      },
    },
  },
  {
    variant: "web",
    name: "Komodo",
    category: "mac",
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
    name: "Redora",
    category: "mac",
    githubUrl: "https://github.com/apurvamukherjee/Readora",
    description:
      "A book reader made for the MacBook. In the making, with more to show soon.",
    tech: [],
    status: "Ongoing",
    images: ["/assets/projects/redora/cover.svg"],
  },
  {
    variant: "web",
    name: "Frost",
    category: "web",
    spineLogo: "/assets/projects/logos/frost.webp",
    description:
      "A Chrome extension that makes <strong>YouTube Music</strong> feel like a native macOS music app. The page takes its colours from the song that's playing, panels turn to frosted glass, the player bar becomes a <strong>floating dock</strong>, and album covers tilt in <strong>3D</strong> toward your pointer. <strong>Lyrics light up word by word</strong> in time with the song, in English letters: Hindi songs read as Hinglish. Eight themes in dark and light, a command bar on ⌘K, a mini player and a Listening Room with the queue as a cover flow.",
    descriptionIsHtml: true,
    tech: ["TypeScript", "Chrome Extensions (MV3)", "CSS", "esbuild"],
    openSource: true,
    githubUrl: "https://github.com/apurvamukherjee/frost-yt-theme-launcher",
    caseStudy: {
      problem:
        "YouTube Music is a great library wrapped in a flat black web page that looks nothing like the rest of a Mac.",
      approach:
        "Frost restyles the page rather than replacing it: play, pause, seek, like and volume stay YouTube Music's own buttons, so they behave exactly as before. A background worker reads the album art to pick the Cover theme's colours. For lyrics it searches LRCLIB, a free community library, for a timed version that somebody has typed in English letters. When there are only words in Hindi, Punjabi or Urdu script, Frost spells the words out by sound, the way people type them. Every word is lit from the player's own clock, so the lyrics keep up when you skip or change the speed. Settings are saved with Chrome sync, so they follow you to other computers.",
      impact:
        "Tried on 202 Hindi songs, it showed timed lyrics in English letters for 194. Eight themes, a keyboard-driven Listening Room and Replay charts that stay on your computer. It runs only on music.youtube.com and collects nothing: all it sends out is song titles, artists and albums, to find lyrics.",
    },
    images: [
      "/assets/projects/frost/player.webp",
      "/assets/projects/frost/listening-room.webp",
      "/assets/projects/frost/lyrics.webp",
      "/assets/projects/frost/themes.webp",
      "/assets/projects/frost/covers.webp",
    ],
    captions: {
      "/assets/projects/frost/player.webp": {
        text: "the page wears the album.",
        alt: "YouTube Music in Frost's Cover theme: the album cover beside the Lyrics tab, with placeholder lyrics lighting up word by word",
      },
      "/assets/projects/frost/listening-room.webp": {
        text: "Listening Room: just the music.",
        alt: "The Listening Room: the queue as a cover flow, a placeholder line lit halfway, and the controls on a glass panel",
      },
      "/assets/projects/frost/lyrics.webp": {
        text: "Hindi songs, in Hinglish.",
        alt: "Lyrics mode in the Listening Room: placeholder lines in Hinglish beside the cover, with the words lit as they are sung",
      },
      "/assets/projects/frost/themes.webp": {
        text: "eight themes, one is yours.",
        alt: "The queue in Frost's eight themes: Cover, macOS, Nocturne, Ember, Tidepool, Aurora, Onyx and Yours",
      },
      "/assets/projects/frost/covers.webp": {
        text: "covers lean toward you.",
        alt: "A row of new albums, with the cover under the pointer tilting in 3D",
      },
    },
  },
  {
    variant: "web",
    name: "Replica",
    category: "web",
    description:
      "Bring a <strong>YouTube or Spotify playlist to Apple Music</strong>. Paste a link, watch every song get matched, play its 30-second preview, then add it with one click. Each song is marked matched, check this or not found, so you know what to double-check. No accounts, no API keys and no sign-in anywhere.",
    descriptionIsHtml: true,
    tech: ["TypeScript", "Node.js", "Vercel Functions", "iTunes Search API"],
    githubUrl: "https://github.com/apurvamukherjee/music-replica",
    liveUrl: "https://music-replica.vercel.app/",
    caseStudy: {
      problem:
        "Moving a playlist to Apple Music usually means a paid tool, or signing in to every service involved.",
      approach:
        "A small Vercel function reads the public playlist once, from YouTube Music's web API or Spotify's embed page, and cleans the titles. The browser then searches Apple's free iTunes catalog itself and scores title and artist matches while ignoring noise like (feat. …) and remaster tags. Apple allows about 20 searches a minute, so requests are spaced 4.5 seconds apart, a gap measured to avoid rejections, with back-off and retry.",
      impact:
        "Zero runtime dependencies and one HTML file for the whole UI. Progress is saved in the browser, so a reopened playlist loads instantly and only new songs are searched.",
    },
    images: [
      "/assets/projects/replica/app.webp",
      "/assets/projects/replica/landing.webp",
      "/assets/projects/replica/phone.webp",
      "/assets/projects/replica/app-light.webp",
    ],
  },
  {
    variant: "web",
    name: "Parley",
    category: "web",
    description:
      "Read your chat exports like a messenger. Drop one or more <code>.jsonl</code> exports and Parley turns them into threads you can <strong>scroll, search, edit and export</strong>, in a window that follows the macOS look with Messages-style bubbles. Everything runs in the browser: files are read on your device, saved to IndexedDB and <strong>never uploaded</strong>.",
    descriptionIsHtml: true,
    tech: ["React 19", "TypeScript", "Vite", "react-window", "IndexedDB"],
    githubUrl: "https://github.com/apurvamukherjee/parley",
    liveUrl: "https://jsonl-reader-gamma.vercel.app/",
    caseStudy: {
      problem:
        "Chat exports arrive as raw .jsonl files: one long line per message, impossible to read, search or fix by hand.",
      approach:
        "Files stream in line by line with a running count, and the thread is virtualized, so an archive of 100,000 messages stays smooth. New files merge by contact, exact instant and text, so an overlapping backup only adds what's new, and messages that share a timestamp keep their order. Edits are stored apart from the import, marked with a dot and can be reverted.",
      impact:
        "Search across every message and contact at once, filters by date and contact, Export this view, light and dark, and a layout that stacks on a phone, all without a server.",
    },
    images: [
      "/assets/projects/parley/dark.webp",
      "/assets/projects/parley/light.webp",
      "/assets/projects/parley/filters.webp",
      "/assets/projects/parley/import.webp",
      "/assets/projects/parley/mobile.webp",
    ],
  },
  {
    variant: "web",
    name: "Kettle UI",
    category: "web",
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
    name: "Last District",
    category: "games",
    description:
      "An original <strong>third-person survival story game</strong> that runs in the browser, set in the fictional harbour city of Port Calder in the winter of 1994. A blackout has left Kettle Row half dark: walk nine city blocks, play <strong>Chapter 1: Brownout</strong> with seven story missions and three side jobs, and survive on health, stamina, food and water through a full day and night cycle with rain, storms and fog.",
    descriptionIsHtml: true,
    tech: ["TypeScript", "Three.js", "Rapier", "Preact", "Vite", "Vitest"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/last-district",
    liveUrl: "https://last-district-mauve.vercel.app/",
    caseStudy: {
      problem:
        "Story-driven open-world games are big desktop installs. I wanted one that opens in a browser tab and still feels like a place.",
      approach:
        "Everything is made in code with no bought assets: the city, the people and the look. Three.js draws the district and Rapier handles physics. Streetlamps, neon, fire barrels and lanterns light the wet streets, and the dark is cover, so staying off lit ground makes you harder to spot. Checkpoints save as you go, and it plays with keyboard and mouse or a controller.",
      impact:
        "A nine-block district with shops, a covered market and a security depot, three firearms and three melee weapons, a minimap and a full district map, built to hold 60 frames a second on a recent laptop.",
    },
    images: [
      "/assets/projects/last-district/title.webp",
      "/assets/projects/last-district/street-night.webp",
      "/assets/projects/last-district/market-hud.webp",
      "/assets/projects/last-district/kestrel.webp",
      "/assets/projects/last-district/metro-plaza.webp",
      "/assets/projects/last-district/map.webp",
    ],
  },
  {
    variant: "web",
    name: "Voidline",
    category: "games",
    spineLogo: "/assets/projects/logos/voidline.webp",
    description:
      "A <strong>first-person story shooter</strong> that runs in the browser, with nothing to install. A city is split by a tear in space, and you run packages across the line for the Kestrel Syndicate until the run your own sibling planned sells you to the Wardens. <strong>Part 1, The Crossing</strong>, has eight missions across five regions of the world map. Built on the AimForge engine, so every gun, map and sound is still <strong>generated in code</strong>.",
    descriptionIsHtml: true,
    tech: ["Three.js", "JavaScript", "WebGL 2", "Web Audio API"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/voidline",
    liveUrl: "https://voidline-kappa.vercel.app/",
    images: ["/assets/projects/voidline/title.webp"],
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
    name: "Pixelpanic",
    category: "games",
    spineLogo: "/assets/projects/logos/pixelpanic.webp",
    description:
      "Real-time multiplayer drawing-and-guessing game for up to 12 players — no accounts, just a name and a room code. <strong>Live incremental stroke sync</strong> so everyone watches the picture happen stroke by stroke, time-decayed scoring with progressive hint reveals, team mode, round-robin tournaments, and seven host-toggleable <strong>chaos modes</strong> (Momentum, Bounty Round, Reverse Mode, Sabotage &amp; more).",
    descriptionIsHtml: true,
    tech: ["React", "TypeScript", "Fastify", "Socket.IO", "Zustand", "Tailwind CSS", "SQLite"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/pixel-panic",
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
    name: "KeyStrike",
    category: "games",
    spineLogo: "/assets/projects/logos/keystrike.svg",
    description:
      "Browser typing-rhythm game — one word at a time, centered on screen, with a shrinking timer underneath. Every song is synthesized live via the Web Audio API, no audio files shipped. <strong>Battle mode</strong> pits up to 4 players in a real-time car race driven by typing speed, with a 2v2 <strong>team mode</strong> where teammates share one car, plus <strong>Duel Mode</strong> — a moonlit sword duel against a rival, solo against a 5-fighter CPU ladder or head-to-head in multiplayer, decided over best-of-3 rounds with its own victory screen.",
    descriptionIsHtml: true,
    tech: ["React 18", "TypeScript", "Vite", "Socket.IO", "Web Audio API", "PWA"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/keystrike",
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
    variant: "app",
    name: "Spency",
    category: "apps",
    spineLogo: "/assets/projects/logos/spency.png",
    description:
      "Budgeting app for people paid monthly. Tell it what's in the bank and what you want left at month end; every morning it gives you one number — <strong>what's safe to spend today</strong> — and Claude keeps it current by reading your payment screenshots over an <strong>MCP connector</strong>. Weekly envelopes, yearly-bill savings, payday-to-payday months and multiple bank accounts.",
    descriptionIsHtml: true,
    tech: ["Next.js", "React", "TypeScript", "Supabase", "TanStack Query", "Zustand", "Tailwind CSS", "MCP", "Zod"],
    status: "Ongoing",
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
    name: "Zenith",
    category: "apps",
    spineLogo: "/assets/projects/logos/zenith.webp",
    description:
      "Local-first personal tracker PWA — training, nutrition, sleep, hydration, study & bike fuel. Zero backend, data never leaves your device. XP leveling system, 84 achievement badges, 125-exercise library, social leaderboard via share codes.",
    tech: ["React 19", "TypeScript", "Ant Design", "Dexie", "Framer Motion"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/zenith",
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
    liveUrl: "https://life-os-plan-and-build.vercel.app/",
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
    liveUrl: "https://learn-mo-swart.vercel.app/",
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
    name: "Code Synth",
    category: "exp",
    spineLogo: "/assets/projects/logos/codesynth.webp",
    description:
      "Synthesis engine that converts code into real-time audio via Web Audio API with sub-10ms latency. Gemini-powered natural-language-to-music generation — describe a sound, get music.",
    tech: ["React", "Web Audio API", "Gemini API"],
    status: "Ongoing",
    githubUrl: "https://github.com/apurvamukherjee/Code-Synth",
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
    liveUrl: "https://gemini-clone-sigma-steel.vercel.app/",
  },
];
