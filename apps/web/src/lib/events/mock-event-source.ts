/**
 * MOCK: plays the scripted workshop updates with delays, inside the browser.
 * Leaving a conversation pauses its story, and coming back carries on.
 * Refreshing the page starts it from the beginning.
 */
import type { Event } from "@atom/contracts";
import {
  goOnlineScript,
  lunchAnswerScript,
  openingScript,
  type Step,
} from "@/mocks/live-events";
import { conversation } from "@/mocks/workshop";
import type { EventSourceAdapter, Unsubscribe } from "./types";

/** One conversation's story: what has happened, and what comes next. */
type Story = { past: Event[]; queue: Step[]; isOnline: boolean; lunchAnswered: boolean };

class MockEventSource implements EventSourceAdapter {
  isPaused = false;
  private stories = new Map<string, Story>();
  private conversationId = "";
  private onEvent: ((event: Event) => void) | null = null;
  private timer: ReturnType<typeof setTimeout> | undefined;

  subscribe(conversationId: string, onEvent: (event: Event) => void): Unsubscribe {
    this.conversationId = conversationId;
    this.onEvent = onEvent;
    // Catch up first, like loading saved events. The reducer skips repeats.
    this.story.past.forEach(onEvent);
    this.scheduleNext();

    return () => {
      // A newer subscriber may have taken over already. Leave that one alone.
      if (this.onEvent !== onEvent) return;
      clearTimeout(this.timer);
      this.onEvent = null;
    };
  }

  play() {
    this.isPaused = false;
    this.scheduleNext();
  }

  pause() {
    this.isPaused = true;
    clearTimeout(this.timer);
  }

  /** Forgets the story. It starts again the next time someone subscribes. */
  restart(conversationId: string) {
    clearTimeout(this.timer);
    this.isPaused = false;
    this.stories.delete(conversationId);
  }

  /** The real engine reads the chat itself. The mock has to be told. */
  handleUserMessage(text: string) {
    if (this.conversationId !== conversation.id) return;
    const { story } = this;

    if (/\bonline\b/i.test(text)) {
      if (story.isOnline) return;
      story.isOnline = true;
      story.queue = goOnlineScript(story.past);
    } else if (isWaitingForLunchAnswer(story)) {
      story.lunchAnswered = true;
      story.queue = [...lunchAnswerScript(story.past), ...story.queue];
    } else {
      return;
    }
    this.scheduleNext();
  }

  private get story(): Story {
    let story = this.stories.get(this.conversationId);
    if (!story) {
      const queue = this.conversationId === conversation.id ? [...openingScript] : [];
      story = { past: [], queue, isOnline: false, lunchAnswered: false };
      this.stories.set(this.conversationId, story);
    }
    return story;
  }

  private scheduleNext() {
    clearTimeout(this.timer);
    const { story } = this;
    const step = story.queue[0];
    if (!step || this.isPaused || !this.onEvent) return;

    this.timer = setTimeout(() => {
      story.queue.shift();
      const event = {
        id: `mock-${story.past.length + 1}`,
        conversation_id: this.conversationId,
        type: step.type,
        payload: step.payload,
        created_at: new Date().toISOString(),
      } as Event;
      story.past.push(event);
      this.onEvent?.(event);
      this.scheduleNext();
    }, step.afterMs);
  }
}

function isWaitingForLunchAnswer(story: Story): boolean {
  const lastLunchEvent = story.past.findLast(
    (event) => "task_id" in event.payload && event.payload.task_id === "task-lunch",
  );
  return lastLunchEvent?.type === "task.needs_input" && !story.lunchAnswered && !story.isOnline;
}

export const mockEventSource = new MockEventSource();
