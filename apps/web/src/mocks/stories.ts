import type { Event } from "@atom/contracts";
import { goOnlineScript, lunchAnswerScript, openingScript, type Step } from "./live-events";
import { samples } from "./samples";
import { conversation as workshop } from "./workshop";

/** What can happen live in one conversation. */
export type StoryScript = {
  opening: Step[];
  /** What happens once the user has answered a task's question, by task id. */
  afterAnswer: Record<string, (past: Event[]) => Step[]>;
  /** A message with these words replaces everything that was still to come. */
  planChange?: { keywords: RegExp; example: string; script: (past: Event[]) => Step[] };
};

const workshopScript: StoryScript = {
  opening: openingScript,
  afterAnswer: { "task-lunch": lunchAnswerScript },
  planChange: {
    keywords: /\bonline\b/i,
    example: "Let's make it online",
    script: goOnlineScript,
  },
};

/** By conversation id. Finished conversations have nothing left to play. */
export const storyScripts = new Map<string, StoryScript>([[workshop.id, workshopScript]]);

for (const { id, live, afterAnswer } of samples) {
  const answers = Object.entries(afterAnswer);
  if (live.length === 0 && answers.length === 0) continue;
  storyScripts.set(id, {
    opening: live,
    afterAnswer: Object.fromEntries(answers.map(([taskId, steps]) => [taskId, () => steps])),
  });
}
