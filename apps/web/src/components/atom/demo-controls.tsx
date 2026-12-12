"use client";

import { useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { mockEventSource } from "@/lib/events/mock-event-source";

/** Only shown while developing. Plays the pretend live updates again. */
export function DemoControls({ onRestart }: { onRestart: () => void }) {
  const [paused, setPaused] = useState(mockEventSource.isPaused);

  function togglePaused() {
    if (paused) mockEventSource.play();
    else mockEventSource.pause();
    setPaused(!paused);
  }

  return (
    <section
      aria-label="Demo controls"
      className="mb-4 space-y-2 rounded-lg border border-dashed p-3 text-xs text-muted-foreground"
    >
      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-auto font-medium text-foreground">Demo</span>
        <Button variant="outline" size="sm" className="h-11 lg:h-7" onClick={togglePaused}>
          {paused ? <Play aria-hidden="true" /> : <Pause aria-hidden="true" />}
          {paused ? "Play" : "Pause"}
        </Button>
        <Button variant="outline" size="sm" className="h-11 lg:h-7" onClick={onRestart}>
          <RotateCcw aria-hidden="true" />
          Restart
        </Button>
      </div>
      <p>To change the plan, send: Let&apos;s make it online</p>
    </section>
  );
}
