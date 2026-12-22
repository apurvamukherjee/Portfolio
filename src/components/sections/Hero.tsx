import { useEffect, useRef, useState } from "react";
import { motion, useInView, useReducedMotion } from "framer-motion";
import { TbArrowRight, TbBrandGithub, TbBrandLinkedin, TbMail } from "react-icons/tb";
import { jumpToSection } from "../../lib/sectionTransition";
import { socialLinks } from "../../data/social";
import { experience } from "../../data/experience";
import { HeroIllustration } from "./HeroIllustration";
import { GlowButton, IconLink, MagneticButton, ScrambleText, TechWord } from "./HeroEffects";
import {
  fadeUp,
  fadeIn,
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

/** The intro band right under the 3D hero: what I do, the calls to action, socials and the
 *  live IST clock. The name and the first look belong to the hero; this plays when scrolled to. */
export function Hero() {
  const reduced = useReducedMotion();
  const introDone = useIntro();
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.25 });
  const play = introDone && inView;
  const item = withMotionPreference(fadeUp, reduced);
  const time = useIstClock();

  return (
    <section
      ref={ref}
      id="intro"
      aria-labelledby="intro-title"
      className="intro-band relative flex w-full scroll-mt-20 items-center justify-center px-6 pt-12 pb-24 sm:px-8 md:px-12 md:pt-16 md:pb-32 lg:px-16"
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-14 lg:grid-cols-[1.08fr_1fr] lg:gap-12">
        <motion.div
          className="flex w-full min-w-0 flex-col items-start"
          initial="hidden"
          animate={play ? "visible" : "hidden"}
          variants={staggerContainer(0.1)}
        >
          <motion.a
            variants={item}
            href={experience.siteUrl}
            target="_blank"
            rel="noopener noreferrer"
            style={{ ["--shine" as string]: 0.12 }}
            className="hover-shine group inline-flex items-center gap-2 rounded-full border border-border bg-surface-raised py-1.5 pl-2.5 pr-3.5 text-xs font-medium text-muted transition-[border-color,color,box-shadow] duration-300 hover:border-accent/50 hover:text-ink hover:shadow-[0_0_24px_-6px_var(--color-accent)]"
          >
            <span aria-hidden className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#28c840] opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#28c840]" />
            </span>
            {currentRole} at <span className="text-ink">{experience.name}</span>
            <TbArrowRight aria-hidden className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-rotate-45 group-hover:text-accent" />
          </motion.a>

          <motion.p variants={item} className="mt-8 font-mono text-sm text-accent md:text-base">
            {"// whoami"}
          </motion.p>

          <motion.h2
            id="intro-title"
            variants={item}
            className="mt-2 text-[clamp(1.7rem,8.6vw,3.6rem)] font-extrabold leading-[1.04] tracking-[-0.035em] text-ink [text-wrap:balance]"
          >
            <ScrambleText text="Full-stack engineer" play={play} className="cursor-default" /> in Kolkata.
          </motion.h2>

          <motion.p
            variants={item}
            className="mt-6 max-w-[34rem] text-lg leading-relaxed text-muted md:text-xl"
          >
            I design and build{" "}
            <ScrambleText text="production-grade" play={play} delay={500} className="cursor-default text-ink/80" /> web
            &amp; mobile apps with <TechWord color="#61dafb" play={play} delay={650}>React</TechWord>,{" "}
            <TechWord color="#a78bfa" play={play} delay={750}>React Native</TechWord> and{" "}
            <TechWord color="#6cc24a" play={play} delay={850}>Node.js</TechWord> —{" "}
            <ScrambleText text="end to end" play={play} delay={950} className="cursor-default text-ink/80" />, from system
            design to <ScrambleText text="deployment" play={play} delay={1050} className="cursor-default text-ink/80" />.
          </motion.p>

          <motion.div variants={item} className="mt-9 flex flex-wrap items-center gap-3">
            <MagneticButton
              href="#projects"
              onClick={(e) => {
                if (jumpToSection("projects")) e.preventDefault();
              }}
            >
              View my work
              <TbArrowRight aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-1" />
            </MagneticButton>
            <GlowButton href={MAIL}>
              <TbMail aria-hidden className="h-4 w-4 transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110 group-hover:text-accent" />
              Get in touch
            </GlowButton>

            <span aria-hidden className="mx-1 hidden h-6 w-px bg-border sm:block" />

            <ul className="hidden items-center gap-1 sm:flex">
              {SOCIALS.map(({ label, href, Icon }) => (
                <li key={label}>
                  <IconLink href={href} label={label}>
                    <Icon className="h-5 w-5" />
                  </IconLink>
                </li>
              ))}
            </ul>
          </motion.div>

          <motion.dl
            variants={item}
            className="mt-12 grid w-full max-w-[34rem] grid-cols-3 gap-4"
          >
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
              <div key={k} className="meta-cell group relative min-w-0 cursor-default border-t border-border pt-5">
                <dt className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted transition-colors duration-300 group-hover:text-accent sm:text-[11px]">{k}</dt>
                <dd className="mt-1.5 truncate text-sm font-semibold text-ink transition-transform duration-300 group-hover:translate-x-1 sm:text-base">{v}</dd>
                <dd className="truncate font-mono text-[11px] text-muted sm:text-xs">{sub}</dd>
              </div>
            ))}
          </motion.dl>
        </motion.div>

        <motion.div
          initial="hidden"
          animate={play ? "visible" : "hidden"}
          variants={withMotionPreference(fadeIn, reduced)}
          transition={{ delay: 0.35 }}
          className="relative w-full min-w-0"
        >
          <div className="hero-recede">
            <HeroIllustration />
          </div>
        </motion.div>
      </div>

    </section>
  );
}
