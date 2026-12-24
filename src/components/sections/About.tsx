import { useState, type ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { Room } from "../story/Room";
import { jumpToSection } from "../../lib/sectionTransition";
import { openNotch } from "../layout/visor-notch/openNotch";
import { GithubStats } from "./GithubStats";
import { PortraitFrame } from "./PortraitFrame";
import { Bulbs, Headphones, Helmet, HomeWindow, Keys } from "./hisroom/RoomArt";
import { appleEase } from "../../lib/motion";
import "./hisroom/hisroom.css";

const MARKED = { backgroundSize: "100% 66%" };

interface HighlightProps {
  /** Reading-order position on the page; sets when the marker reaches it. */
  order: number;
  /** Section id the phrase links to. */
  to: string;
  /** Runs instead of the section jump. */
  action?: () => void;
  children: ReactNode;
}

/** A key phrase, gone over with a marker once you get to it. */
function Highlight({ order, to, action, children }: HighlightProps) {
  const reduced = useReducedMotion();

  return (
    <motion.span
      initial={reduced ? MARKED : { backgroundSize: "0% 66%" }}
      whileInView={MARKED}
      viewport={{ once: true, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.5, ease: appleEase, delay: 0.3 + order * 0.16 }}
      className="nb-mark"
    >
      <a
        href={`#${to}`}
        onClick={(e) => {
          if (action) {
            e.preventDefault();
            action();
          } else if (jumpToSection(to)) e.preventDefault();
        }}
      >
        {children}
      </a>
    </motion.span>
  );
}

const SNAPS = [
  { src: "/assets/board/me-hoops.webp", alt: "Apurva at a basketball court at night", note: "after hours" },
  { src: "/assets/board/me-trek.webp", alt: "Apurva on a trek in Uttarakhand", note: "uttarakhand. close call." },
];

function Snaps({ small }: { small?: boolean }) {
  return (
    <div className={`hr-snaps ${small ? "is-small" : ""}`}>
      {SNAPS.map(({ src, alt, note }) => (
        <figure key={src} className="hr-snap">
          <img src={src} alt={alt} width={240} height={240} loading="lazy" decoding="async" />
          <figcaption>{note}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Floor 3: his room. The short version is on the page by the window. */
export function About() {
  const [up, setUp] = useState(false);

  return (
    <Room
      id="about"
      scene={
        <>
          <span className="hr-bulbs">
            <Bulbs />
          </span>
          <span className="hr-floor" />
        </>
      }
    >
      <div className="hr-grid">
        <div>
          <div className="nb on-paper">
            <p>
              CSE, KIIT '26. <Highlight order={0} to="skills">Software engineer</Highlight>{" "}
              in Kolkata building for the web, with{" "}
              <Highlight order={1} to="projects">clean architecture</Highlight> and code that
              doesn't break. I own features end to end: system design, APIs,
              React and React Native UI. Shipped live production apps and{" "}
              <Highlight order={2} to="projects">50+ reusable React components</Highlight>.
            </p>
            <p>
              Pitched at{" "}
              <Highlight order={3} to="leadership">India Mobile Congress 2025</Highlight>, judged{" "}
              <Highlight order={4} to="leadership">DriveBlaze Hackathon</Highlight>. Side
              projects: 8-player multiplayer Monopoly, and a macOS app that
              turns the <Highlight order={5} to="home" action={openNotch}>MacBook notch</Highlight> into a
              music player. Off the clock: a Stage 2 2014 Honda CBR250R and close-call treks in Uttarakhand.
            </p>
          </div>

          <div className="hr-shelf">
            <button
              type="button"
              className="hr-thing"
              aria-label="Helmet. Lift the visor"
              aria-pressed={up}
              data-cursor={up ? "shut it" : "lift"}
              onClick={() => setUp((on) => !on)}
            >
              <Helmet />
            </button>
            <button
              type="button"
              className="hr-thing is-phones"
              aria-label="Headphones. Open the music player at the top of the page"
              data-cursor="play music"
              onClick={openNotch}
            >
              <Headphones />
            </button>
            <Snaps />
            <span aria-hidden className="hr-plank" />
            <span aria-hidden className="hr-keys">
              <Keys />
            </span>
          </div>
          <Snaps small />
        </div>

        <div className="hr-side">
          <div aria-hidden className="hr-window">
            <div className="hr-pane">
              <HomeWindow />
              <span className="hr-rain" />
              <span className="hr-mullion" />
            </div>
            <span className="hr-curtain is-l" />
            <span className="hr-curtain is-r" />
            <span className="hr-rod" />
            <span className="hr-sill" />
          </div>
          <figure className="hr-frame">
            <div className="hr-mat on-paper">
              <PortraitFrame src="/assets/img/graduation.jpeg" alt="Apurva Mukherjee at his KIIT graduation" />
            </div>
            <figcaption className="hr-plate">graduation day</figcaption>
          </figure>
        </div>
      </div>

      <GithubStats />
    </Room>
  );
}
