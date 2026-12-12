/**
 * MOCK: plays scripted updates with delays, inside the browser.
 * Leaving a conversation pauses its story, and coming back carries on.
 * Refreshing the page starts it from the beginning.
 */
import type { Event } from "@atom/contracts";
import { getConversation } from "@/mocks";
import type { Step } from "@/mocks/live-events";
import { storyScripts } from "@/mocks/stories";
import type { EventSourceAdapter, Unsubscribe } from "./types";

/** One conversation's story: what has happened, and what comes next. */
type Story = { past: Event[]; queue: Step[]; planChanged: boolean; answered: Set<string> };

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
    const script = storyScripts.get(this.conversationId);
    const { story } = this;
    if (!script || story.planChanged) return;

    if (script.planChange?.keywords.test(text)) {
      story.planChanged = true;
      story.queue = script.planChange.script(story.past);
    } else {
      const taskId = Object.keys(script.afterAnswer).find((id) => isWaitingForAnswer(story, id));
      if (!taskId) return;
      story.answered.add(taskId);
      story.queue = [...script.afterAnswer[taskId](story.past), ...story.queue];
    }
    this.scheduleNext();
  }

  private get story(): Story {
    let story = this.stories.get(this.conversationId);
    if (!story) {
      story = {
        past: [...(getConversation(this.conversationId)?.history ?? [])],
        queue: [...(storyScripts.get(this.conversationId)?.opening ?? [])],
        planChanged: false,
        answered: new Set(),
      };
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

function isWaitingForAnswer(story: Story, taskId: string): boolean {
  const lastEvent = story.past.findLast(
    (event) => "task_id" in event.payload && event.payload.task_id === taskId,
  );
  return lastEvent?.type === "task.needs_input" && !story.answered.has(taskId);
}

export const mockEventSource = new MockEventSource();
