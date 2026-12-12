/**
 * PRETEND engine. It picks a ready-made reply by looking for simple keywords.
 * There is no AI here. The real engine (Person 2) will replace it.
 */
const replies: { keywords: RegExp; text: string }[] = [
  {
    keywords: /\b(online|remote|virtual|zoom)\b/i,
    text: `Got it, so the plan changes to online. Here's what that means:

Keep: the goal, the group size and the agenda topics.
Change: the schedule, because long video calls are tiring. Shorter sessions would work better.
Stop: the venue search, since you don't need a room any more.

Should I update the plan this way?`,
  },
  {
    keywords: /\b(hi|hello|hey)\b/i,
    text: "Hi! Tell me what you're working on, and I'll help you split it into smaller tasks.",
  },
];

const defaultReply = `Okay. I'd split that into three parts: find out what matters most, compare the options, then draft a plan for you to check.

Before I start, is there a deadline or a budget I should know about?`;

export function pickReply(text: string): string {
  return replies.find((reply) => reply.keywords.test(text))?.text ?? defaultReply;
}

/** Sends the reply one word at a time, the way a real AI reply arrives. */
export function streamReply(text: string): ReadableStream<Uint8Array> {
  const words = pickReply(text).split(/(?<=\s)(?=\S)/);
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
