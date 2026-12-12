/**
 * PRETEND engine. It picks a ready-made reply by looking for simple keywords.
 * There is no AI here. The real engine (Person 2) will replace it.
 */
import { samples } from "./samples";
import { conversation as workshop } from "./workshop";

type Reply = { keywords: RegExp; text: string };

const workshopReplies: Reply[] = [
  {
    keywords: /\b(online|remote|virtual|zoom)\b/i,
    text: `Got it, the workshop is online now. I'm updating the work:

Keep: the goal, the group size and the agenda topics.
Change: the agenda, so it suits video calls.
Stop: anything that's only needed for meeting in person.

You can watch the tasks change in the Work tab.`,
  },
  {
    keywords:
      /\b(allerg\w*|diets?|vegetarians?|vegan|halal|gluten|nuts?|food|lunch|nobody|no one|none)\b/i,
    text: "Thanks, that helps. I'll plan lunch around that.",
  },
];

const greeting: Reply = {
  keywords: /\b(hi|hello|hey)\b/i,
  text: "Hi! Tell me what you're working on, and I'll help you split it into smaller tasks.",
};

const defaultReply = `Okay. I'd split that into three parts: find out what matters most, compare the options, then draft a plan for you to check.

Before I start, is there a deadline or a budget I should know about?`;

export function pickReply(conversationId: string, text: string): string {
  const sample = samples.find(({ id }) => id === conversationId);
  if (sample) return sample.reply;

  const replies = conversationId === workshop.id ? [...workshopReplies, greeting] : [greeting];
  return replies.find((reply) => reply.keywords.test(text))?.text ?? defaultReply;
}

/** Sends the reply one word at a time, the way a real AI reply arrives. */
export function streamReply(conversationId: string, text: string): ReadableStream<Uint8Array> {
  const words = pickReply(conversationId, text).split(/(?<=\s)(?=\S)/);
  const encoder = new TextEncoder();
  let next = 0;

  return new ReadableStream(
    {
      async pull(controller) {
        await new Promise((resolve) => setTimeout(resolve, next === 0 ? 600 : 45));
        controller.enqueue(encoder.encode(words[next++]));
        if (next === words.length) controller.close();
      },
    },
    // Make each word only when it is needed, so stopping early stops the work.
    { highWaterMark: 0 },
  );
}
