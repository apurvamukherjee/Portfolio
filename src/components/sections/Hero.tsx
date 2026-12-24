import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { TbArrowRight, TbBrandGithub, TbBrandLinkedin, TbMail } from "react-icons/tb";
import { jumpToSection } from "../../lib/sectionTransition";
import { socialLinks } from "../../data/social";
import { experience } from "../../data/experience";
import { HeroIllustration } from "./HeroIllustration";
import { ScrambleText, TechWord } from "./HeroEffects";
import { Fingerprint, InterviewScene, Mirror } from "./interview/InterviewArt";
import { Room } from "../story/Room";
import "./interview/interview.css";
import {
  fadeUp,
  staggerContainer,
  withMotionPreference,
} from "../../lib/motion";
import { useIntro } from "../../hooks/useIntro";

const IST = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit",
  minute: "2-digit",
  hour12: false,
  timeZone: "Asia/Kolkata",
});

function useIstClock(): string {
  const [time, setTime] = useState(() => IST.format(new Date()));
  useEffect(() => {
    const id = setInterval(() => setTime(IST.format(new Date())), 15_000);
    return () => clearInterval(id);
  }, []);
  return time;
}

const currentRole = experience.roles.find((r) => r.status === "Current")?.role ?? "Software Engineer";
const linkFor = (icon: string) => socialLinks.find((l) => l.icon === icon)?.href ?? "#";
const SOCIALS = [
  { label: "GitHub", href: linkFor("github"), Icon: TbBrandGithub },
  { label: "LinkedIn", href: linkFor("linkedin"), Icon: TbBrandLinkedin },
] as const;
const MAIL = linkFor("mail");

/** Floor 4: the interview room. My file lies open on the table, and my own computer is still running. */
export function Hero() {
  const reduced = useReducedMotion();
  const introDone = useIntro();
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -30% 0px" });
  const play = introDone && inView;
  const item = withMotionPreference(fadeUp, reduced);
  const time = useIstClock();
  const [lit, setLit] = useState(false);

  return (
    <Room id="intro" plainSign labelledBy="intro-title" scene={<InterviewScene />}>
      <button
        type="button"
        className="iv-mirror"
        aria-label="One-way mirror. See who is behind it"
        aria-pressed={lit}
        data-cursor="who's there?"
        onClick={() => setLit((on) => !on)}
      >
        <Mirror />
        <span className="iv-said" role="status">
          {lit && "The rubber duck. It hears every bug first and it has never told anyone."}
        </span>
      </button>

      <div className="iv-table" ref={ref}>
        <div className="fo" data-open={play || undefined}>
          <span aria-hidden className="fo-back">
            <span className="fo-tab">0001 · Apurva Mukherjee</span>
          </span>
          <motion.div
            className="fo-sheet on-paper"
            initial="hidden"
            animate={play ? "visible" : "hidden"}
            variants={staggerContainer(0.08, 0.35)}
          >
            <span aria-hidden className="fo-print">
              <Fingerprint />
            </span>
            <motion.a
              variants={item}
              href={experience.siteUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="fo-role group"
            >
              <span aria-hidden className="relative flex h-2.5 w-2.5 flex-none">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#1f9d3a] opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#1f9d3a]" />
              </span>
              <span>
                {currentRole} at <b>{experience.name}</b>
              </span>
              <TbArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-45" />
            </motion.a>

            <motion.h2 id="intro-title" variants={item} className="fo-title">
              <ScrambleText text="Full-stack engineer" play={play} className="cursor-default" /> in Kolkata.
            </motion.h2>

            <motion.p variants={item} className="fo-lead">
              I design and build{" "}
              <ScrambleText text="production-grade" play={play} delay={500} className="cursor-default font-semibold" /> web
              &amp; mobile apps with <TechWord color="#0b7285" play={play} delay={650}>React</TechWord>,{" "}
              <TechWord color="#5f3dc4" play={play} delay={750}>React Native</TechWord> and{" "}
              <TechWord color="#2b8a3e" play={play} delay={850}>Node.js</TechWord>,{" "}
              <ScrambleText text="end to end" play={play} delay={950} className="cursor-default font-semibold" />, from system
              design to <ScrambleText text="deployment" play={play} delay={1050} className="cursor-default font-semibold" />.
            </motion.p>

            <motion.div variants={item} className="fo-act">
              <a
                href="#projects"
                className="key is-red"
                onClick={(e) => {
                  if (jumpToSection("projects")) e.preventDefault();
                }}
              >
                View my work
              </a>
              <a href={MAIL} className="key">
                <TbMail aria-hidden className="h-4 w-4" />
                Get in touch
              </a>
              <ul className="fo-social">
                {SOCIALS.map(({ label, href, Icon }) => (
                  <li key={label}>
                    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label}>
                      <Icon className="h-5 w-5" />
                    </a>
                  </li>
                ))}
              </ul>
            </motion.div>

            <motion.dl variants={item} className="fo-facts">
              {[
                {
                  k: "Based in",
                  v: "Kolkata, IN",
                  sub: (
                    <>
                      {time.slice(0, 2)}
                      <span className="animate-pulse-dot motion-reduce:animate-none">:</span>
                      {time.slice(3)} IST
                    </>
                  ),
                },
                { k: "Education", v: "Computer Sci.", sub: "KIIT · '26" },
                { k: "Focus", v: "Full-stack", sub: "Web · Mobile" },
              ].map(({ k, v, sub }) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>
                    <b>{v}</b>
                    {sub}
                  </dd>
                </div>
              ))}
            </motion.dl>
          </motion.div>
          {/* The front of the folder. It lifts off as you sit down. */}
          <span aria-hidden className="fo-flap">
            <span className="fo-stamp">case file</span>
            <span className="fo-line">subject: Apurva Mukherjee</span>
            <span className="fo-line">opened: day one. still open.</span>
          </span>
        </div>

        <div className="cr">
          <span aria-hidden className="cr-tag">
            exhibit A
            <br />
            still running
          </span>
          <div className="cr-box">
            <div className="cr-screen">
              <HeroIllustration />
            </div>
            <div aria-hidden className="cr-chin">
              <span className="cr-vents" />
              <span className="cr-badge">apurva-286</span>
              <span className="cr-led" />
              <span className="cr-knob" />
            </div>
          </div>
          <span aria-hidden className="cr-foot" />
        </div>
      </div>
    </Room>
  );
}
