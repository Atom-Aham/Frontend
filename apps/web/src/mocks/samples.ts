/**
 * FAKE example conversations. The people, sources, quotes and prices are all
 * made up. Each one shows a different stage of ATOM's work:
 * - japan: still working, and asks a question after a while
 * - laptop: waiting for an answer
 * - bakery: still working, after one task failed
 * - exams: finished
 * - flat: finished, after the plan changed halfway
 */
import type { Finding, Task, TaskStatus, Understanding } from "@atom/contracts";
import type { Step } from "./live-events";

export type Sample = {
  id: string;
  title: string;
  /** The day it started, such as "2026-12-09". */
  day: string;
  chat: ["user" | "atom", string][];
  understanding: Understanding;
  tasks: Task[];
  /** Had already happened when the conversation opens. */
  history: Step[];
  /** Plays once the conversation is open. */
  live: Step[];
  /** Plays once the user has answered a task's question, by task id. */
  afterAnswer: Record<string, Step[]>;
  /** ATOM's reply to any new message. */
  reply: string;
};

function task(id: string, title: string, instructions: string, agent_kind = "research"): Task {
  return {
    id,
    plan_id: `plan-${id.split("-")[0]}`,
    title,
    instructions,
    depends_on: [],
    assumption_ids: [],
    status: "queued",
    agent_kind,
  };
}

function finding(
  task_id: string,
  day: string,
  source: string,
  summary: string,
  quote: string,
): Finding {
  return {
    id: `find-${source}`,
    task_id,
    summary,
    evidence: [
      { quote, source_url: `https://example.com/${source}`, retrieved_at: `${day}T09:30:00Z` },
    ],
    assumption_ids: [],
    validity: "current",
  };
}

const started = (task_id: string): Step => ({
  afterMs: 2000,
  type: "task.started",
  payload: { task_id },
});

const progress = (task_id: string, note: string, status?: TaskStatus): Step => ({
  afterMs: 2500,
  type: "task.progress",
  payload: { task_id, note, status },
});

const asked = (task_id: string, question: string): Step => ({
  afterMs: 2500,
  type: "task.needs_input",
  payload: { task_id, question },
});

const completed = (task_id: string): Step => ({
  afterMs: 3000,
  type: "task.completed",
  payload: { task_id },
});

const failed = (task_id: string, reason: string): Step => ({
  afterMs: 2500,
  type: "task.failed",
  payload: { task_id, reason },
});

const found = (item: Finding, validity: Finding["validity"] = "current"): Step => ({
  afterMs: 2500,
  type: "finding.created",
  payload: { finding: { ...item, validity } },
});

/** Moves the budget question from "Still to decide" to "Decided". */
const budgetDecided = (before: Understanding, question: string): Step => ({
  afterMs: 1000,
  type: "understanding.updated",
  payload: {
    change: "Plan updated: you told me your budget.",
    understanding: {
      ...before,
      decisions: [...before.decisions, "It fits the budget you told me"],
      open_questions: before.open_questions.filter((open) => open !== question),
      version: before.version + 1,
    },
  },
});

const japanBudget = "How much do you want to spend on a room each night?";

const japanUnderstanding: Understanding = {
  conversation_id: "japan",
  goal: "Plan a ten-day first trip to Japan for two people in April.",
  decisions: ["Two people are going", "It's ten days in April", "Three places to stay at most"],
  open_questions: [japanBudget, "Which city should come first?"],
  assumptions: [
    { id: "asm-japan-mix", text: "You want cities and quiet places", status: "confirmed" },
    { id: "asm-japan-train", text: "You're happy to travel by train", status: "assumed" },
  ],
  version: 1,
};

const japan: Sample = {
  id: "japan",
  title: "Ten days in Japan",
  day: "2026-12-09",
  chat: [
    ["user", "My sister and I want to spend ten days in Japan in April. We've never been."],
    [
      "atom",
      "Lovely! I'm assuming you'd like a mix of cities and quiet places. I'll compare routes, places to stay and train tickets, then draft a day-by-day plan.",
    ],
    ["user", "Yes, and we don't want to change hotels every night."],
    ["atom", "Got it. I'll keep it to three places to stay at most."],
  ],
  understanding: japanUnderstanding,
  tasks: [
    task("japan-route", "Compare routes", "Find routes with no more than three stops."),
    task("japan-stay", "Find places to stay", "Look for rooms for two, close to a station."),
    task("japan-train", "Check train tickets", "Compare a rail pass with single tickets."),
    task("japan-plan", "Draft the daily plan", "Write a relaxed plan for all ten days.", "writing"),
  ],
  history: [
    started("japan-route"),
    found(
      finding(
        "japan-route",
        "2026-12-09",
        "first-trip-routes",
        "Tokyo, Kanazawa and Kyoto fit well into ten days.",
        "Three bases leave time to slow down.",
      ),
    ),
    completed("japan-route"),
    started("japan-train"),
  ],
  live: [
    progress("japan-train", "2 of 3 ticket types compared"),
    started("japan-stay"),
    found(
      finding(
        "japan-train",
        "2026-12-09",
        "rail-pass-guide",
        "Single tickets cost less than a rail pass for this route.",
        "A pass only pays off with several long trips a week.",
      ),
    ),
    completed("japan-train"),
    asked("japan-stay", japanBudget),
  ],
  afterAnswer: {
    "japan-stay": [
      budgetDecided(japanUnderstanding, japanBudget),
      progress("japan-stay", "Looking for rooms that match your answer", "running"),
      found(
        finding(
          "japan-stay",
          "2026-12-09",
          "april-rooms",
          "Rooms near Kanazawa station fill up early in April.",
          "Book cherry blossom dates at least three months ahead.",
        ),
      ),
      completed("japan-stay"),
      started("japan-plan"),
      progress("japan-plan", "6 of 10 days planned"),
      completed("japan-plan"),
    ],
  },
  reply: "Thanks, I've noted that for your trip. I'll use it while I plan the rest.",
};

const laptopBudget = "What's the most you want to spend?";

const laptopUnderstanding: Understanding = {
  conversation_id: "laptop",
  goal: "Choose a light laptop for essays and some coding.",
  decisions: ["It weighs less than 1.5 kg", "Battery life matters most"],
  open_questions: [laptopBudget],
  assumptions: [
    { id: "asm-laptop-games", text: "You don't need it for big games", status: "assumed" },
    { id: "asm-laptop-new", text: "You want a new one, not a used one", status: "assumed" },
  ],
  version: 1,
};

const laptop: Sample = {
  id: "laptop",
  title: "Laptop for college",
  day: "2026-12-08",
  chat: [
    ["user", "I need a laptop for college. I'll mostly write essays and do a bit of coding."],
    [
      "atom",
      "Sure. For that, battery life and a good keyboard matter more than a fast graphics card. I'll compare a few and check what students say about them.",
    ],
    ["user", "It should be light too. I'll carry it all day."],
    ["atom", "Good point. I'll only look at ones under 1.5 kg."],
  ],
  understanding: laptopUnderstanding,
  tasks: [
    task("laptop-needs", "List what matters", "Turn your needs into a checklist.", "planning"),
    task("laptop-reviews", "Read student reviews", "Find what students like and dislike."),
    task("laptop-compare", "Compare three laptops", "Compare weight, battery and price."),
  ],
  history: [
    started("laptop-needs"),
    completed("laptop-needs"),
    started("laptop-reviews"),
    found(
      finding(
        "laptop-reviews",
        "2026-12-08",
        "student-laptop-survey",
        "Students regret a short battery life more than a slow laptop.",
        "Most complaints were about hunting for a socket.",
      ),
    ),
    found(
      finding(
        "laptop-reviews",
        "2026-12-08",
        "memory-test",
        "16 GB of memory is enough for essays and beginner coding.",
        "We saw no difference above 16 GB in everyday work.",
      ),
    ),
    completed("laptop-reviews"),
    started("laptop-compare"),
    asked("laptop-compare", laptopBudget),
  ],
  live: [],
  afterAnswer: {
    "laptop-compare": [
      budgetDecided(laptopUnderstanding, laptopBudget),
      progress("laptop-compare", "1 of 3 laptops checked", "running"),
      progress("laptop-compare", "3 of 3 laptops checked"),
      found(
        finding(
          "laptop-compare",
          "2026-12-08",
          "light-laptop-test",
          "The lightest of the three also lasts the longest: 14 hours.",
          "It ran for 14 hours and 10 minutes in our writing test.",
        ),
      ),
      completed("laptop-compare"),
    ],
  },
  reply: "Thanks, I've noted that. I'll use it to choose your laptop.",
};

const bakery: Sample = {
  id: "bakery",
  title: "Website for a bakery",
  day: "2026-12-06",
  chat: [
    ["user", "My aunt runs a small bakery and wants a simple website. Where do we start?"],
    [
      "atom",
      "Let's start with what her customers need: opening hours, the menu and how to order. I'll look at other bakery websites, compare website builders and draft the text.",
    ],
    ["user", "She wants people to order cakes online, but pay in the shop."],
    ["atom", "That keeps it simple. An order form is enough, so she won't need online payments."],
  ],
  understanding: {
    conversation_id: "bakery",
    goal: "Make a simple bakery website where people can order cakes.",
    decisions: ["People order online", "People pay in the shop"],
    open_questions: ["Who will update the menu?", "Are there good photos of the cakes?"],
    assumptions: [
      { id: "asm-bakery-phone", text: "Most visitors use a phone", status: "confirmed" },
      { id: "asm-bakery-code", text: "Your aunt doesn't want to write code", status: "assumed" },
    ],
    version: 1,
  },
  tasks: [
    task("bakery-examples", "Study other bakery websites", "Note what the best ones share."),
    task("bakery-builders", "Compare website builders", "Find ones with a free order form."),
    task("bakery-name", "Check the web address", "See if the bakery's name is still free."),
    task("bakery-text", "Draft the text", "Write the home page, menu and order page.", "writing"),
  ],
  history: [
    started("bakery-examples"),
    found(
      finding(
        "bakery-examples",
        "2026-12-06",
        "small-shop-websites",
        "Opening hours are what visitors look for first.",
        "Seven in ten visitors checked the hours before anything else.",
      ),
    ),
    completed("bakery-examples"),
    started("bakery-name"),
    failed("bakery-name", "The web address checker didn't answer after three tries."),
    started("bakery-builders"),
  ],
  live: [
    progress("bakery-builders", "2 of 5 builders compared"),
    started("bakery-text"),
    progress("bakery-text", "Home page written"),
    progress("bakery-builders", "5 of 5 builders compared"),
    found(
      finding(
        "bakery-builders",
        "2026-12-06",
        "website-builder-test",
        "Two of the five builders include a free order form.",
        "Forms are part of the free plan, up to 50 orders a month.",
      ),
    ),
    completed("bakery-builders"),
    progress("bakery-text", "Menu and order page written"),
    completed("bakery-text"),
  ],
  afterAnswer: {},
  reply: "Okay, I've noted that for the bakery website.",
};

const exams: Sample = {
  id: "exams",
  title: "Study plan for exams",
  day: "2026-12-04",
  chat: [
    ["user", "I have maths, physics and chemistry exams in five weeks. Help me plan my studying."],
    [
      "atom",
      "Five weeks is enough time. I'll find out which study methods work best, then spread the subjects over your week.",
    ],
    ["user", "Physics is my weakest. I can study two hours a day, but not on Sundays."],
    [
      "atom",
      "Your plan is ready. Physics gets three days a week, maths two and chemistry one. Sundays are free, and the last week is only for practice exams.",
    ],
  ],
  understanding: {
    conversation_id: "exams",
    goal: "Be ready for maths, physics and chemistry exams in five weeks.",
    decisions: [
      "Two hours a day",
      "Sundays are free",
      "Physics gets the most time",
      "The last week is for practice exams",
    ],
    open_questions: [],
    assumptions: [
      { id: "asm-exams-papers", text: "You can get old exam papers", status: "confirmed" },
    ],
    version: 1,
  },
  tasks: [
    task("exams-methods", "Find what works", "Look for study methods with good evidence."),
    task("exams-topics", "List the topics", "Sort the topics by how hard they are.", "planning"),
    task("exams-plan", "Make the weekly plan", "Spread the topics over five weeks.", "planning"),
  ],
  history: [
    started("exams-methods"),
    found(
      finding(
        "exams-methods",
        "2026-12-04",
        "self-testing-study",
        "Testing yourself works better than reading notes again.",
        "Students who tested themselves remembered far more a week later.",
      ),
    ),
    found(
      finding(
        "exams-methods",
        "2026-12-04",
        "spaced-study",
        "Short sessions over many days beat one long session.",
        "Spreading the same hours over a week raised the scores.",
      ),
    ),
    completed("exams-methods"),
    started("exams-topics"),
    completed("exams-topics"),
    started("exams-plan"),
    completed("exams-plan"),
  ],
  live: [],
  afterAnswer: {},
  reply:
    "The study plan is finished, but I can still change it. Which day or subject should be different?",
};

const flatsNearOffice = finding(
  "flat-areas",
  "2026-12-01",
  "rent-by-tram-stop",
  "Flats near the office cost about a third more.",
  "Rents fall quickly after the fourth tram stop.",
);

const flat: Sample = {
  id: "flat",
  title: "Moving to a new flat",
  day: "2026-12-01",
  chat: [
    ["user", "I'm moving for a new job in January and need a flat close to the office."],
    ["atom", "Congratulations! I'll compare areas near the office and plan the move."],
    ["user", "Change of plan: I can work from home, so it doesn't need to be close anymore."],
    [
      "atom",
      "That gives you more choice. I stopped checking travel times and looked at quieter, cheaper areas instead. The moving checklist is ready too.",
    ],
  ],
  understanding: {
    conversation_id: "flat",
    goal: "Find a quiet flat with room for a desk, and move in January.",
    decisions: ["You move in January", "You work from home", "The flat needs room for a desk"],
    open_questions: ["Do you want to bring your own furniture?"],
    assumptions: [
      { id: "asm-flat-office", text: "You need to live near the office", status: "rejected" },
      { id: "asm-flat-internet", text: "You need fast internet", status: "confirmed" },
    ],
    version: 2,
  },
  tasks: [
    task("flat-areas", "Compare areas", "Compare rent, noise and internet speed."),
    task("flat-travel", "Check travel times", "Measure the trip to the office from each area."),
    task("flat-checklist", "Write a moving checklist", "List what to do in four weeks.", "writing"),
  ],
  history: [
    started("flat-areas"),
    found(flatsNearOffice),
    started("flat-travel"),
    progress("flat-travel", "Stopped because you work from home now.", "cancelled"),
    found(flatsNearOffice, "stale"),
    progress("flat-areas", "Looking at quieter areas now"),
    found(
      finding(
        "flat-areas",
        "2026-12-01",
        "internet-by-area",
        "The north side is quiet and has fast internet.",
        "Fibre reaches nine out of ten homes north of the river.",
      ),
    ),
    completed("flat-areas"),
    started("flat-checklist"),
    completed("flat-checklist"),
  ],
  live: [],
  afterAnswer: {},
  reply:
    "The work for your move is finished, but I can pick it up again. What would you like to change?",
};

/** Newest first. */
export const samples: Sample[] = [japan, laptop, bakery, exams, flat];
