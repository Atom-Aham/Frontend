"use client";

import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from "react";
import Link from "next/link";
import { Check, ChevronDown, Pencil, X, Quote, Sparkles, Eye, Route, ShieldCheck, History, Hand, MessagesSquare, Share2, MessageCircleHeart } from "lucide-react";
import { Logo } from "@/components/atom/logo";
import { useArrivalSteps, usePinnedStep, useScrollScenes, words } from "@/lib/motion/use-scroll-scenes";
import { ScreenGallery } from "./screen-gallery";
import b from "./buttons.module.css";
import s from "./sections.module.css";

const v = (vars: Record<string, string | number>) => vars as CSSProperties;

/**
 * Everything below the first screen. Some parts move with the scroll, like the
 * words that light up one by one. Others play by themselves once they are in
 * view, like the constellation and the board of what stays and what goes. The examples are made up, and say so.
 */
export function LandingSections() {
  const root = useRef<HTMLDivElement>(null);
  useScrollScenes(root);

  return (
    <div ref={root} className={s.sections}>
      <AboutSection />
      <HowItWorks />
      <DirectionSection />
      <KeepReviseStop />
      <EvidenceSection />
      <TrustGrid />
      <InsideTheApp />
      <Faqs />
      <FinalCall />
      <Footer />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* What ATOM is: the paragraph lights up word by word as you scroll.   */

const aboutText =
  "Every AI you use starts from zero. ATOM remembers for all of them: how you like to work, what you decided and why. You just keep working.";

const aboutFlow = [
  {
    icon: MessageCircleHeart,
    title: "You talk to your AI",
    text: "Claude, Codex, Cursor or VS Code. Use the one you like, the way you always do.",
  },
  {
    icon: Share2,
    title: "It saves what matters",
    text: "Goals, decisions, preferences and facts become short notes, sorted by project.",
  },
  {
    icon: MessagesSquare,
    title: "The next one knows",
    text: "Open another app and it already has the notes. No explaining it all again.",
  },
];

function AboutSection() {
  const list = words(aboutText);
  return (
    <section id="about" className={`${s.section} ${s.first}`}>
      <div className={s.row}>
        <div data-reveal className={s.reveal}>
          <p className={s.label}>What ATOM is</p>
          <h2>
            One memory. <em>Every</em> AI you use.
          </h2>
          <p data-scene="through" className={s.statement} style={v({ "--n": list.length })}>
            {list.map((word, i) => (
              <span key={i} style={v({ "--i": i })}>
                {word}{" "}
              </span>
            ))}
          </p>
        </div>
        <div data-scene="through" className={s["orbit-wrap"]}>
          <OrbitPicture />
        </div>
      </div>
      <ol className={s.flow}>
        {aboutFlow.map(({ icon: Icon, title, text }, i) => (
          <li key={title} data-reveal className={`${s["flow-card"]} ${s.reveal} ${s.lift} glass-panel`} style={v({ "--i": i })}>
            <span className={s["flow-step"]}>{String(i + 1).padStart(2, "0")}</span>
            <span className={s["flow-icon"]}>
              <Icon aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

const agents = [
  { r: 70, size: 7, duration: 14, start: 0 },
  { r: 115, size: 9, duration: 22, start: 120 },
  { r: 115, size: 6, duration: 22, start: 300 },
  { r: 160, size: 8, duration: 34, start: 60 },
  { r: 160, size: 5, duration: 34, start: 220 },
];

/**
 * One core (ATOM) with AI apps that join it one after another as you scroll.
 * The moving parts are plain elements, not SVG: the graphics card can turn those
 * without redrawing the picture. Sizes are out of 400, the picture's own width.
 */
function OrbitPicture() {
  return (
    <div className={s.orbit} role="img" aria-label="ATOM in the middle with your AI apps circling it">
      <span className={s["orbit-glow"]} />
      <svg viewBox="0 0 400 400" aria-hidden="true">
        {[70, 115, 160].map((r, i) => (
          <circle
            key={r}
            cx="200"
            cy="200"
            r={r}
            pathLength={1}
            fill="none"
            stroke="rgba(255,255,255,0.18)"
            className={s["orbit-ring"]}
            style={v({ "--k": i })}
          />
        ))}
        <circle cx="200" cy="200" r="30" fill="#050505" stroke="#e8e8e8" strokeWidth="2" />
      </svg>
      {agents.map((agent, i) => (
        <span key={i} className={s["orbit-arm"]} style={{ rotate: `${agent.start}deg` }}>
          <span className={s.spin} style={{ animationDuration: `${agent.duration}s` }}>
            <span
              className={s.agent}
              style={v({ "--k": i, left: `${(200 + agent.r) / 4}%`, width: `${agent.size / 2}%` })}
            />
          </span>
        </span>
      ))}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* How it works: a pinned stage, four steps, a tab bar that fills.     */

const steps = [
  { title: "Connect your AI", text: "Paste one address into the app you use and sign in. That's the whole setup." },
  { title: "Work as usual", text: "Talk about your project. Your AI saves the things worth keeping as short notes." },
  { title: "See every note", text: "Open the dashboard to read what was saved. Fix it, delete it or mark it private." },
  { title: "Share a project", text: "Invite a friend, and their AI can read it too. Private notes stay with you." },
];

function HowItWorks() {
  const scene = useRef<HTMLDivElement>(null);
  const { step, goTo } = usePinnedStep(scene, steps.length);

  return (
    <section id="how-it-works" className={s.section}>
      <div data-reveal className={s.reveal}>
        <p className={s.label}>How it works</p>
        <h2>
          From one address to a memory, <em>in four steps</em>.
        </h2>
      </div>
      <div ref={scene} data-scene="pin" className={s.pin} style={v({ "--steps": steps.length })}>
        <div className={s.sticky}>
          <div className={s.stage}>
            <div className={s["stage-copy"]}>
              {steps.map((item, i) => (
                <div key={item.title} className={s["stage-text"]} data-active={step === i || undefined} aria-hidden={step !== i}>
                  <span className={s["step-number"]}>{String(i + 1).padStart(2, "0")}</span>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              ))}
            </div>
            <div className={`${s.window} glass-panel`}>
              <div className={s.bar} aria-hidden="true">
                <span />
                <span />
                <span />
                <em>Example</em>
              </div>
              <div className={s["window-body"]}>
                <StepGoal active={step === 0} />
                <StepWork active={step === 1} />
                <StepNotes active={step === 2} />
                <StepShare active={step === 3} />
              </div>
            </div>
          </div>
          <div className={s.tabs} role="tablist" aria-label="Steps">
            {steps.map((item, i) => (
              <button
                key={item.title}
                type="button"
                role="tab"
                aria-selected={step === i}
                className={s.tab}
                style={v({ "--k": i })}
                onClick={() => goTo(i)}
              >
                <span className={s["tab-fill"]} aria-hidden="true" />
                <span className={s["tab-label"]}>{item.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function Panel({ active, k, children }: { active: boolean; k: number; children: ReactNode }) {
  return (
    <div className={s.panel} data-active={active || undefined} aria-hidden={!active} style={v({ "--k": k })}>
      {children}
    </div>
  );
}

function StepGoal({ active }: { active: boolean }) {
  const address = words("https://api.atom.ahamtatva.in/mcp");
  return (
    <Panel active={active} k={0}>
      <p className={s.who}>Your AI app</p>
      <p className={s.bubble}>Paste the address of the connector you want to add.</p>
      <p className={`${s.who} ${s.late}`}>You</p>
      <p className={`${s.bubble} ${s.mine} ${s.typed}`} style={v({ "--n": address.length, overflowWrap: "anywhere" })}>
        {address.map((w, i) => (
          <span key={i} style={v({ "--i": i })}>
            {w}
          </span>
        ))}
      </p>
      <p className={`${s.bubble} ${s.late2}`}>ATOM is connected. I&apos;ll remember what matters from now on.</p>
    </Panel>
  );
}

const savedNotes = [
  ["Goal", "Launch the campus food app before spring."],
  ["Decision", "Use Postgres for the database."],
  ["Decision", "Students pay at the counter for now."],
  ["Fact", "Leo builds the kitchen screen."],
];

function StepWork({ active }: { active: boolean }) {
  const rows = [
    { title: "Use Postgres", note: "Decision · saved", done: true },
    { title: "Pay at the counter", note: "Decision · saving" },
  ];
  return (
    <Panel active={active} k={1}>
      <p className={`${s.bubble} ${s.mine}`}>Let&apos;s use Postgres. And no online payments yet, students can pay at the counter.</p>
      <ul className={s.tasks}>
        {rows.map((row, i) => (
          <li key={row.title} style={v({ "--i": i })} data-done={row.done || undefined}>
            <span className={s.dot} aria-hidden="true" />
            <div>
              <b>{row.title}</b>
              <small>{row.note}</small>
              <span className={s.meter} aria-hidden="true">
                <span />
              </span>
            </div>
          </li>
        ))}
      </ul>
      <p className={`${s.bubble} ${s.late2}`}>Got it. I saved both decisions to Campus food app.</p>
    </Panel>
  );
}

function StepNotes({ active }: { active: boolean }) {
  return (
    <Panel active={active} k={2}>
      <div className={s.card}>
        <p className={s["card-title"]}>Campus food app</p>
        <p className={s["card-sub"]}>Four notes. Change any of them.</p>
        <ol className={s["plan-list"]}>
          {savedNotes.map(([kind, text], i) => (
            <li key={text} style={v({ "--i": i })}>
              <span>{i + 1}</span>
              <div>
                <b>{kind}</b>
                <small>{text}</small>
              </div>
            </li>
          ))}
        </ol>
        <div className={s["card-actions"]}>
          <span className={s["fake-approve"]}>New note</span>
          <span className={s["fake-btn"]}>Share</span>
        </div>
      </div>
    </Panel>
  );
}

function StepShare({ active }: { active: boolean }) {
  return (
    <Panel active={active} k={3}>
      <div className={`${s.card} ${s.finding}`}>
        <p className={s["finding-tag"]}>
          <Sparkles aria-hidden="true" /> A question from Leo
        </p>
        <p className={s["finding-text"]}>Do orders need a pickup time?</p>
        <blockquote className={s.quote}>
          <span className={s.mark}>No. First come, first served in the first version.</span>
        </blockquote>
        <p className={s.source}>Leo&apos;s AI reads your answer the next time it checks.</p>
        <div className={s["card-actions"]}>
          <span className={s["fake-approve"]}>Send answer</span>
        </div>
      </div>
    </Panel>
  );
}

/* ------------------------------------------------------------------ */
/* Change direction: a constellation that draws itself in view.        */

/** The piece of sky the figure is drawn on. */
const SKY = { w: 640, h: 500 };

/**
 * A figure close to the Big Dipper that also reads as a route: from your goal
 * around the bowl to the turn, then on along the handle in the new direction.
 * The first plan is the faint, dotted branch that isn't followed any more.
 * [x, y, size in pixels, when it lights up in seconds]
 */
type Star = readonly [x: number, y: number, size: number, at: number];

const stars = {
  rim: [74, 268, 34, 0.1],
  base: [112, 392, 26, 0.35],
  floor: [262, 402, 22, 0.55],
  hub: [270, 284, 38, 0.75],
  // The first plan
  old1: [376, 336, 16, 1],
  old2: [448, 420, 14, 1.2],
  old3: [566, 404, 18, 1.4],
  // The new direction
  new1: [368, 230, 28, 2.3],
  new2: [464, 192, 34, 2.6],
  new3: [572, 96, 44, 2.95],
} satisfies Record<string, Star>;

/** Faint neighbours that belong to no figure, as in a real sky. */
const neighbours: Star[] = [
  [477, 177, 11, 2.7],
  [168, 168, 12, 0.5],
  [214, 96, 9, 0.9],
  [186, 330, 9, 0.7],
  [330, 62, 13, 1.1],
  [520, 262, 12, 1.3],
  [604, 236, 9, 1],
  [34, 148, 10, 0.4],
  [334, 462, 10, 0.8],
  [420, 290, 8, 1.2],
  [24, 446, 12, 0.6],
];

type Line = { from: Star; to: Star; at: number; kind: "route" | "side" | "old" };

const lines: Line[] = [
  { from: stars.rim, to: stars.base, at: 0.25, kind: "route" },
  { from: stars.base, to: stars.floor, at: 0.55, kind: "route" },
  { from: stars.floor, to: stars.hub, at: 0.9, kind: "route" },
  // Closes the bowl, quietly, so it stays a constellation
  { from: stars.rim, to: stars.hub, at: 0.9, kind: "side" },
  { from: stars.hub, to: stars.old1, at: 1.15, kind: "old" },
  { from: stars.old1, to: stars.old2, at: 1.35, kind: "old" },
  { from: stars.old2, to: stars.old3, at: 1.55, kind: "old" },
  { from: stars.hub, to: stars.new1, at: 2.2, kind: "route" },
  { from: stars.new1, to: stars.new2, at: 2.5, kind: "route" },
  { from: stars.new2, to: stars.new3, at: 2.8, kind: "route" },
];

/**
 * Where a line sits. It is a plain, turned element like the stars, not SVG, and
 * stops a little before each star, the way star maps draw them.
 */
function between([x1, y1, s1]: Star, [x2, y2, s2]: Star) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const start = s1 * 0.16 + 4;
  const gaps = start + s2 * 0.16 + 4;
  return {
    ...place(x1 + ((x2 - x1) * start) / length, y1 + ((y2 - y1) * start) / length),
    "--l": (length - gaps) / SKY.w,
    rotate: `${((Math.atan2(y2 - y1, x2 - x1) * 180) / Math.PI).toFixed(2)}deg`,
  };
}

const place = (x: number, y: number) => ({ left: `${(x / SKY.w) * 100}%`, top: `${(y / SKY.h) * 100}%` });

function Constellation() {
  return (
    <div
      data-play
      className={s.sky}
      role="img"
      aria-label="A constellation that works like a route: from your goal to the moment you say actually, then on in a new direction. The first plan fades."
    >
      <div className={s["sky-sway"]}>
        {lines.map(({ from, to, at, kind }, i) => (
          <span key={i} className={s.line} data-kind={kind} style={v({ ...between(from, to), "--at": `${at}s` })} />
        ))}
        {[...Object.values(stars), ...neighbours].map(([x, y, size, at]) => (
          <span
            key={`${x}-${y}`}
            className={s.star}
            style={v({ ...place(x, y), "--d": size / SKY.w, "--at": `${at}s`, "--x": x })}
          >
            <span />
          </span>
        ))}
        <span className={s["sky-note"]} style={v({ ...place(206, 236), "--at": "1.9s" })}>
          actually&hellip;
        </span>
        <span className={s["sky-note"]} data-quiet style={v({ ...place(20, 226), "--at": "0.3s" })}>
          your goal
        </span>
        <span className={s["sky-note"]} data-quiet style={v({ ...place(500, 424), "--at": "1.7s" })}>
          the first plan
        </span>
      </div>
    </div>
  );
}

function DirectionSection() {
  return (
    <section id="features" className={s.section}>
      <div className={`${s.row} ${s["sky-row"]}`}>
        <div data-play className={s["pen-head"]}>
          <p className={s.label}>Change direction anytime</p>
          <h2 className={s["pen-title"]}>
            <span className={s["pen-word"]}>
              <svg className={s.scribble} viewBox="0 0 600 160" preserveAspectRatio="none" aria-hidden="true">
                <path
                  pathLength={1}
                  d="M18 104 C 120 40, 260 30, 380 52 S 560 70, 586 40 M40 128 C 180 80, 330 70, 470 88 S 560 112, 580 96"
                />
              </svg>
              Say &ldquo;actually&hellip;&rdquo;
            </span>{" "}
            and the notes <em>follow</em>.
          </h2>
          <p className={s.text}>
            Plans change. Tell your AI &ldquo;actually, let&apos;s do this instead&rdquo; and the new decision
            takes the old one&apos;s place. The old one is kept as history, so you can always see what changed.
          </p>
        </div>
        <Constellation />
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* What stays and what goes: one change, shown in one go on arrival.    */

const board = [
  {
    title: "Goal",
    before: "Launch the campus food app before spring.",
    after: "Launch the campus food app before spring.",
    action: "keep" as const,
    why: "Nothing about the goal changed.",
  },
  {
    title: "Decision: database",
    before: "Use MySQL for the database.",
    after: "Use Postgres for the database.",
    action: "revise" as const,
    why: "You changed your mind. The old one stays as history.",
  },
  {
    title: "Decision: payments",
    before: "Students pay at the counter for now.",
    after: "Students pay at the counter for now.",
    action: "keep" as const,
    why: "It doesn't depend on the database.",
  },
  {
    title: "Assumption",
    before: "The canteen sends its menu as a MySQL file.",
    after: "The canteen sends its menu as a MySQL file.",
    action: "stop" as const,
    why: "It relied on the old decision.",
  },
];

const actionLabel = { keep: "Stays", revise: "Replaced", stop: "Out of date" };
const actionIcon = { keep: Check, revise: Pencil, stop: X };

function KeepReviseStop() {
  const scene = useRef<HTMLDivElement>(null);
  const step = useArrivalSteps(scene, 6);
  // 0: running. 1: the message. 2-5: one decision each.
  const said = step >= 1;
  return (
    <section className={s.section} aria-labelledby="krs-title">
      <div ref={scene}>
        <div className={s["krs-stage"]}>
          <div className={s["krs-head"]}>
            <p className={s.label}>One change, sorted out</p>
            <h2 id="krs-title">
              It keeps what&apos;s <em>still true</em>.
            </h2>
          </div>
          <div className={s.krs}>
            <div className={`${s["krs-chat"]} glass-panel`}>
              <p className={s["krs-title"]}>
                Campus food app <em className={s.example}>Example</em>
              </p>
              <p className={s.bubble} data-on>
                I read your notes on the food app. We&apos;re building it with MySQL.
              </p>
              <p className={`${s.bubble} ${s.mine}`} data-on={said || undefined}>
                Actually, let&apos;s use Postgres.
              </p>
              <p className={s.bubble} data-on={step >= 2 || undefined}>
                Saved. Postgres takes the place of MySQL, and one note that relied on it is out of date.
              </p>
              <div className={s["stale-card"]} data-on={step >= 5 || undefined}>
                <span className={s.chip}>Out of date</span>
                <p>The canteen sends its menu as a MySQL file.</p>
                <small>It relied on MySQL.</small>
              </div>
            </div>
            <ul className={s.board} aria-live="polite">
              {board.map((row, i) => {
                const decided = step >= i + 2;
                const Icon = actionIcon[row.action];
                return (
                  <li
                    key={row.title}
                    className={`${s["board-row"]} glass-panel`}
                    data-action={decided ? row.action : undefined}
                    data-running={!said || undefined}
                  >
                    <div className={s["board-top"]}>
                      <b>{row.title}</b>
                      <span className={s.stamp}>
                        {decided ? (
                          <>
                            <Icon aria-hidden="true" /> {actionLabel[row.action]}
                          </>
                        ) : said ? (
                          "Checking…"
                        ) : (
                          "Current"
                        )}
                      </span>
                    </div>
                    <p className={s.swap}>
                      <span data-old>{row.before}</span>
                      <span data-new>{row.after}</span>
                    </p>
                    <small className={s.why}>{decided ? row.why : " "}</small>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Evidence: a light sweeps over the finding, a highlighter marks it.   */

function EvidenceSection() {
  return (
    <section className={s.section}>
      <div className={s.row}>
        <div data-reveal className={s.reveal}>
          <p className={s.label}>Every note says where it came from</p>
          <h2>
            Nothing you have to take <em>on faith</em>.
          </h2>
          <p className={s.text}>
            Each note shows if you said it or your AI worked it out. A finding always carries its source.
            Notes that no longer fit aren&apos;t quietly kept: they&apos;re marked{" "}
            <span className={s.chip}>Out of date</span>.
          </p>
          <p className={s.text}>
            Text that looks like a password or a key is refused, so it doesn&apos;t end up in a note.
          </p>
        </div>
        <div data-scene="through" className={s.lit}>
          <article className={`${s["evidence-card"]} glass-panel`}>
            <span className={s.sweep} aria-hidden="true" />
            <p className={s["finding-tag"]}>
              <Sparkles aria-hidden="true" /> Finding
            </p>
            <p className={s["evidence-title"]}>Lunch is the busy time.</p>
            <blockquote className={s.quote}>
              <Quote aria-hidden="true" className={s["quote-icon"]} />
              <span className={s.mark}>The two canteens serve about 900 lunches</span> on a weekday.
            </blockquote>
            <dl className={s.facts}>
              <div>
                <dt>Source</dt>
                <dd>Canteen manager, on the phone</dd>
              </div>
              <div>
                <dt>Saved</dt>
                <dd>18 Dec 2026</dd>
              </div>
              <div>
                <dt>Seen by</dt>
                <dd>You and Leo</dd>
              </div>
            </dl>
            <p className={s["example-note"]}>Example note. The numbers are made up.</p>
          </article>
        </div>
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */

const trust = [
  { icon: Hand, title: "Only what you share", text: "Projects are yours alone until you invite someone, and they have to accept first." },
  { icon: Eye, title: "See everything it knows", text: "Every note is on your dashboard. Change it or delete it, and that is what your AI apps read next time." },
  { icon: Route, title: "Notes follow your changes", text: "A new decision replaces the old one, and notes that relied on it are marked out of date." },
  { icon: ShieldCheck, title: "Private means private", text: "Mark a note only for you, and nobody you share with ever sees it." },
  { icon: History, title: "Pick up where you left off", text: "Switch apps or come back next month. Your goals and decisions are still there." },
  { icon: Sparkles, title: "Questions find you", text: "A friend's AI is missing something? They leave you a question, and you answer when you can." },
];

/** Moves each tile's light to the pointer, without redrawing anything in React. */
function lightTiles(event: PointerEvent<HTMLUListElement>) {
  const { clientX, clientY } = event;
  const tiles = [...event.currentTarget.children] as HTMLElement[];
  const boxes = tiles.map((tile) => tile.getBoundingClientRect());
  tiles.forEach((tile, i) => {
    tile.style.setProperty("--mx", `${clientX - boxes[i].left}px`);
    tile.style.setProperty("--my", `${clientY - boxes[i].top}px`);
  });
}

function TrustGrid() {
  return (
    <section className={s.section}>
      <div data-reveal className={s.reveal}>
        <p className={s.label}>Built so you stay in charge</p>
        <h2>
          Clear about what it does, <em>every step</em>.
        </h2>
      </div>
      <ul className={s.bento} onPointerMove={lightTiles}>
        {trust.map(({ icon: Icon, title, text }, i) => (
          <li key={title} data-reveal className={`${s.tile} ${s.reveal} ${s.lift} glass-panel`} style={v({ "--i": i })}>
            <span className={s["tile-icon"]}>
              <Icon aria-hidden="true" />
            </span>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Inside the app: rest the cursor on a picture and it opens up.       */

function InsideTheApp() {
  return (
    <section className={s.section}>
      <div data-reveal className={s.reveal}>
        <p className={s.label}>Inside the app</p>
        <h2>
          Everything it knows, <em>on one screen</em>.
        </h2>
      </div>
      <ScreenGallery />
    </section>
  );
}

/* ------------------------------------------------------------------ */

const faqs = [
  {
    question: "Which AI apps work with it?",
    answer: "Claude, Claude Code, Codex, Cursor and VS Code. Other apps that can add a remote MCP server with sign-in should work too.",
  },
  {
    question: "Does ATOM read all my chats?",
    answer: "No. ATOM only has the notes your AI app sends it, and the ones you write yourself. You can read and delete every one.",
  },
  {
    question: "Who can see my notes?",
    answer: "Your projects are visible to you until you invite someone. They have to accept, and they can read but never change anything. Notes marked only for you stay hidden from them.",
  },
  {
    question: "What happens when I change my mind?",
    answer: "Tell your AI. The new decision replaces the old one, which is kept as history. Notes linked to the old one are marked out of date.",
  },
  {
    question: "What if it saved something wrong?",
    answer: "Open the note on your dashboard and fix it or delete it. Every AI you connected sees the change the next time it looks.",
  },
];

function Faqs() {
  return (
    <section id="faqs" className={s.section}>
      <div data-reveal className={s.reveal}>
        <p className={s.label}>FAQs</p>
        <h2>
          Good <em>questions</em>.
        </h2>
      </div>
      <div className={s.faqs}>
        {faqs.map((faq, i) => (
          <details key={faq.question} data-reveal className={`${s.reveal} ${s.lift} glass-panel`} style={v({ "--i": i })}>
            <summary>
              {faq.question}
              <ChevronDown aria-hidden="true" />
            </summary>
            <p>{faq.answer}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

function FinalCall() {
  return (
    <section data-scene="through" className={`${s.section} ${s.final}`}>
      <span className={s.beam} aria-hidden="true" />
      <div data-gather data-reveal className={s.reveal}>
        <h2>
          Where <em>everything</em> begins.
        </h2>
        <p className={s.text}>Create your account, connect an AI and never explain it all twice.</p>
        <div className={s["final-actions"]}>
          <Link href="/sign-in" className={`${b.btn} ${b.solid}`}>
            Create your account
          </Link>
          <Link href="/sign-in" className={`${b.btn} ${b.glass}`}>
            Sign in
          </Link>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className={s.footer}>
      <a href="#top" aria-label="ATOM, back to top">
        <Logo className="gap-2.5 text-[17px]" />
      </a>
      <nav aria-label="Footer">
        <a href="#about">About</a>
        <a href="#how-it-works">How it works</a>
        <a href="#features">Features</a>
        <a href="#faqs">FAQs</a>
        <Link href="/sign-in">Sign in</Link>
      </nav>
      <a href="#top">Back to top</a>
    </footer>
  );
}
