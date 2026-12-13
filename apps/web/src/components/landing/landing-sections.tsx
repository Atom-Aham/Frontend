"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { Logo } from "@/components/atom/logo";
import s from "./sections.module.css";

/** Everything below the first screen: what ATOM is and how it works. */
export function LandingSections() {
  const root = useRef<HTMLDivElement>(null);

  // Each part slides in gently the first time it comes into view.
  useEffect(() => {
    const parts = root.current?.querySelectorAll<HTMLElement>(`.${s.reveal}`) ?? [];
    const watcher = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add(s.shown);
          watcher.unobserve(entry.target);
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.12 },
    );
    parts.forEach((part) => watcher.observe(part));
    return () => watcher.disconnect();
  }, []);

  return (
    <div ref={root} className={s.sections}>
      <section id="about" className={s.section}>
        <div className={s.row}>
          <div className={s.reveal}>
            <p className={s.label}>What ATOM is</p>
            <h2>
              One companion. A <em>team</em> behind it.
            </h2>
            <p className={s.text}>
              You talk to ATOM like you would to a friend who&apos;s good at getting things
              done. Behind that one conversation, ATOM splits your goal into tasks and hands
              them to a team of agents: small helpers that each look into one thing for you.
            </p>
            <p className={s.text}>
              You never have to manage them. You just keep talking.
            </p>
          </div>
          <div className={s.reveal}>
            <OrbitPicture />
          </div>
        </div>
      </section>

      <section id="how-it-works" className={s.section}>
        <div className={s.reveal}>
          <p className={s.label}>How it works</p>
          <h2>
            From a goal to answers, <em>in four steps</em>.
          </h2>
        </div>
        <ol className={s.steps}>
          {steps.map((step, index) => (
            <li key={step.title} className={s.reveal} style={{ transitionDelay: `${index * 0.08}s` }}>
              <span className={s["step-number"]}>{String(index + 1).padStart(2, "0")}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </li>
          ))}
        </ol>
        <div className={s.row}>
          <Screen
            src="/landing/sections/plan.webp"
            width={1390}
            height={1260}
            alt="ATOM showing a plan of six tasks for a workshop, with Approve, Edit and Cancel buttons"
          />
          <Screen
            src="/landing/sections/work.webp"
            width={702}
            height={1700}
            alt="The Work tab: each task is a small planet, with lists of running, waiting and finished tasks"
            tall
          />
        </div>
      </section>

      <section id="features" className={s.section}>
        <div className={s.row}>
          <div className={s.reveal}>
            <p className={s.label}>Change direction anytime</p>
            <h2>
              Say &ldquo;actually&hellip;&rdquo; and the work <em>follows</em>.
            </h2>
            <p className={s.text}>
              Plans change. Tell ATOM &ldquo;actually, focus on this&rdquo; and the work that&apos;s
              already running adapts to it. Nothing starts over from scratch.
            </p>
            <p className={s.text}>
              Findings that no longer fit aren&apos;t quietly kept. They&apos;re marked{" "}
              <span className={s.chip}>Out of date</span> so you always know what still holds.
            </p>
          </div>
          <Screen
            src="/landing/sections/direction.webp"
            width={1405}
            height={785}
            alt="A conversation where the user adds a new detail and ATOM changes its plan to match"
          />
        </div>
      </section>

      <section className={s.section}>
        <div className={s.reveal}>
          <p className={s.label}>Every finding shows its evidence</p>
          <h2>
            Nothing you have to take <em>on faith</em>.
          </h2>
          <p className={cxText()}>
            Each finding comes with the source it came from, when it was checked, why it matters
            now and what has to be true for it to hold. And ATOM shows you what it understood
            about your goal, so you can correct it in one click.
          </p>
        </div>
        <div className={s.pair}>
          <Screen
            src="/landing/sections/findings.webp"
            width={1420}
            height={580}
            alt="A finding about train tickets with its quote, its source, why it matters now and Use it or Dismiss buttons"
            caption="A finding, with its source and when it was checked"
          />
          <Screen
            src="/landing/sections/understood.webp"
            width={702}
            height={1460}
            alt="The Understood tab: the goal, what's decided, what's still open and assumptions you can mark true or not true"
            caption="What ATOM understood, which you can correct"
            tall
          />
        </div>
      </section>

      <section className={s.section}>
        <div className={s.row}>
          <div className={s.reveal}>
            <p className={s.label}>Pick up where you left off</p>
            <h2>
              Come back to it <em>exactly</em> as it was.
            </h2>
            <p className={s.text}>
              Every conversation keeps its plan, its findings and what ATOM understood. Open it
              again tomorrow or next week and carry on from the same spot.
            </p>
            <ul className={s.soon}>
              <li>
                <span className={s.chip}>Coming next</span> Carry on from your phone or laptop
              </li>
              <li>
                <span className={s.chip}>Coming next</span> Connect your own sources, like email
                and Drive
              </li>
            </ul>
          </div>
          <Screen
            src="/landing/sections/conversations.webp"
            width={1600}
            height={1000}
            alt="The ATOM app with a list of earlier conversations on the left"
          />
        </div>
      </section>

      <section className={s.section}>
        <div className={s.reveal}>
          <p className={s.label}>Roadmap</p>
          <h2>
            Where ATOM is <em>going</em>.
          </h2>
        </div>
        <div className={s.roadmap}>
          <RoadPicture />
          {roadmap.map((stage, index) => (
            <div key={stage.when} className={s.reveal} style={{ transitionDelay: `${index * 0.1}s` }}>
              <p className={s.when}>{stage.when}</p>
              <ul>
                {stage.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section id="faqs" className={s.section}>
        <div className={s.reveal}>
          <p className={s.label}>FAQs</p>
          <h2>
            Good <em>questions</em>.
          </h2>
        </div>
        <div className={s.faqs}>
          {faqs.map((faq) => (
            <details key={faq.question} className={s.reveal}>
              <summary>{faq.question}</summary>
              <p>{faq.answer}</p>
            </details>
          ))}
        </div>
      </section>

      <section className={`${s.section} ${s.final}`}>
        <div className={s.reveal}>
          <h2>
            Where <em>everything</em> begins.
          </h2>
          <p className={s.text}>Tell ATOM what you&apos;re working towards. It takes it from there.</p>
          <Link href="/sign-in" className={s.cta}>
            Get started
          </Link>
        </div>
      </section>

      <footer className={s.footer}>
        <Logo className="gap-2 text-sm" />
        <p>&copy; ATOM</p>
        <a href="#top">Back to top</a>
      </footer>
    </div>
  );
}

function cxText() {
  return `${s.text} ${s.wide}`;
}

const steps = [
  { title: "Tell ATOM your goal", text: "Say what you want in your own words, as you would to a person." },
  { title: "Approve the plan", text: "ATOM shows the tasks it would do. Change any of them. Nothing starts until you say yes." },
  { title: "Keep chatting", text: "Agents work in the background while you carry on the conversation." },
  { title: "Findings arrive", text: "Results show up at the moment they're useful, each with its sources." },
];

const roadmap = [
  { when: "Now", items: ["Talk to ATOM in one conversation", "Agents work in the background", "Findings with their sources"] },
  { when: "Next", items: ["Carry on across your devices", "Connect your own sources"] },
  { when: "Later", items: ["ATOMs that work together between people, with handoffs you can trust", "Gets better the more you use it"] },
];

const faqs = [
  {
    question: "What is an agent?",
    answer: "A small helper that does one task for you, like comparing prices or reading up on a topic. ATOM gives each task to its own agent and keeps track of all of them.",
  },
  {
    question: "Does it keep working while I'm away?",
    answer: "Tasks run in the background while you keep chatting. When you come back to a conversation, everything is where you left it.",
  },
  {
    question: "Can I change my mind in the middle of a task?",
    answer: "Yes. Just say so in the chat. Running work adapts, and findings that no longer fit are marked out of date instead of being kept silently.",
  },
  {
    question: "Where do the findings come from?",
    answer: "Each finding shows the source it came from and when it was checked, so you can look for yourself.",
  },
  {
    question: "What if ATOM gets something wrong about me?",
    answer: "Open the Understood tab. It lists what ATOM thinks you want and what it assumed. Fix anything there and the work updates.",
  },
];

/** A picture of the app in a glass frame. */
function Screen({
  src, width, height, alt, caption, tall,
}: { src: string; width: number; height: number; alt: string; caption?: ReactNode; tall?: boolean }) {
  return (
    <figure className={`${s.screen} ${s.reveal} ${tall ? s.tall : ""}`}>
      <div className={s.frame}>
        <div className={s.bar} aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <Image
          src={src}
          width={width}
          height={height}
          alt={alt}
          sizes="(max-width: 900px) 92vw, 640px"
          className={s.shot}
        />
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}

/** One core (ATOM) with small agents circling it. */
function OrbitPicture() {
  return (
    <svg viewBox="0 0 400 400" className={s.orbit} role="img" aria-label="ATOM in the middle with agents circling it">
      <defs>
        <radialGradient id="core-glow">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.5" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="200" cy="200" r="110" fill="url(#core-glow)" />
      {[70, 115, 160].map((r) => (
        <circle key={r} cx="200" cy="200" r={r} fill="none" stroke="rgba(255,255,255,0.14)" />
      ))}
      <circle cx="200" cy="200" r="30" fill="#050505" stroke="#e8e8e8" strokeWidth="2" />
      {[
        { r: 70, size: 7, duration: 14, start: 0 },
        { r: 115, size: 9, duration: 22, start: 120 },
        { r: 115, size: 6, duration: 22, start: 300 },
        { r: 160, size: 8, duration: 34, start: 60 },
        { r: 160, size: 5, duration: 34, start: 220 },
      ].map((agent, index) => (
        <g key={index} transform={`rotate(${agent.start} 200 200)`}>
          <g className={s.spin} style={{ animationDuration: `${agent.duration}s` }}>
            <circle cx={200 + agent.r} cy="200" r={agent.size} fill="#d8d8d8" />
          </g>
        </g>
      ))}
    </svg>
  );
}

/** A path that runs on and branches out: now, next, later. */
function RoadPicture() {
  return (
    <svg viewBox="0 0 1000 90" className={s.road} aria-hidden="true" preserveAspectRatio="none">
      <path d="M20 45 H520" stroke="#e8e8e8" strokeWidth="2" fill="none" />
      <path d="M520 45 H760" stroke="rgba(255,255,255,0.45)" strokeWidth="2" strokeDasharray="6 8" fill="none" />
      <path d="M760 45 C840 45 860 15 980 15 M760 45 H980 M760 45 C840 45 860 75 980 75" stroke="rgba(255,255,255,0.25)" strokeWidth="2" strokeDasharray="2 8" fill="none" />
      <circle cx="40" cy="45" r="8" fill="#ffffff" />
      <circle cx="520" cy="45" r="7" fill="#0a0a0a" stroke="#e8e8e8" strokeWidth="2" />
      <circle cx="760" cy="45" r="7" fill="#0a0a0a" stroke="rgba(255,255,255,0.5)" strokeWidth="2" />
    </svg>
  );
}
