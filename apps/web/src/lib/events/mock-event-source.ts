/**
 * MOCK: plays the scripted workshop updates with delays, inside the browser.
 * Opening the conversation again starts the story from the beginning.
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

class MockEventSource implements EventSourceAdapter {
  private conversationId = "";
  private onEvent: ((event: Event) => void) | null = null;
  private queue: Step[] = [];
  private past: Event[] = [];
  private isOnline = false;
  private playing = false;
  private timer: ReturnType<typeof setTimeout> | undefined;

  subscribe(conversationId: string, onEvent: (event: Event) => void): Unsubscribe {
    this.conversationId = conversationId;
    this.onEvent = onEvent;
    this.queue = conversationId === conversation.id ? [...openingScript] : [];
    this.past = [];
    this.isOnline = false;
    this.play();

    return () => {
      // A newer subscriber may have taken over already. Leave that one alone.
      if (this.onEvent !== onEvent) return;
      this.pause();
      this.onEvent = null;
    };
  }

  play() {
    this.playing = true;
    this.scheduleNext();
  }

  pause() {
    this.playing = false;
    clearTimeout(this.timer);
  }

  /** The real engine reads the chat itself. The mock has to be told. */
  handleUserMessage(text: string) {
    if (this.conversationId !== conversation.id) return;

    if (/\bonline\b/i.test(text)) {
      if (this.isOnline) return;
      this.isOnline = true;
      this.queue = goOnlineScript(this.past);
    } else if (this.isWaitingForLunchAnswer()) {
      this.queue = [...lunchAnswerScript, ...this.queue];
    } else {
      return;
    }
    if (this.playing) this.scheduleNext();
  }

  private isWaitingForLunchAnswer(): boolean {
    const lastLunchEvent = this.past.findLast(
      (event) => "task_id" in event.payload && event.payload.task_id === "task-lunch",
    );
    const answerQueued = this.queue.some((step) => lunchAnswerScript.includes(step));
    return lastLunchEvent?.type === "task.needs_input" && !answerQueued && !this.isOnline;
  }

  private scheduleNext() {
    clearTimeout(this.timer);
    const step = this.queue[0];
    if (!step) return;

    this.timer = setTimeout(() => {
      this.queue.shift();
      const event = {
        id: `mock-${this.past.length + 1}`,
        conversation_id: this.conversationId,
        type: step.type,
        payload: step.payload,
        created_at: new Date().toISOString(),
      } as Event;
      this.past.push(event);
      this.onEvent?.(event);
      this.scheduleNext();
    }, step.afterMs);
  }
}

export const mockEventSource = new MockEventSource();
