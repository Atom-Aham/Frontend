"use client";

import { useId, useRef, useState, type ReactNode } from "react";
import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Dialog } from "@base-ui/react/dialog";
import { X } from "lucide-react";
import { BlackHole } from "@/components/atom/black-hole";
import { Button } from "@/components/ui/button";
import { messageOf } from "@/lib/memory/client";
import { cn } from "@/lib/utils";

/** Small pieces every dashboard page uses. */

export function Panel({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border bg-glass p-5", className)}>{children}</div>;
}

export function PageHeader({ label, title, text, children }: {
  label: string;
  title: string;
  text?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 max-w-2xl">
        <p className="font-wordmark text-[0.65rem] tracking-[0.18em] text-muted-foreground uppercase">{label}</p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-balance wrap-anywhere">{title}</h1>
        {text && <p className="mt-2 text-muted-foreground wrap-anywhere">{text}</p>}
      </div>
      {children && <div className="flex flex-wrap gap-2">{children}</div>}
    </header>
  );
}

export function SectionTitle({ children, count }: { children: ReactNode; count?: number }) {
  return (
    <h2 className="mb-3 flex items-baseline gap-2 text-sm font-medium text-foreground/90">
      {children}
      {count !== undefined && <span className="text-xs font-normal text-muted-foreground">{count}</span>}
    </h2>
  );
}

/** Nothing here yet, with the black hole for company. */
export function Empty({ title, text, children }: { title: string; text: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center overflow-hidden py-6 text-center">
      <BlackHole sizes="288px" className="w-72" />
      <h2 className="text-lg font-medium">{title}</h2>
      <p className="mt-1 max-w-sm text-balance text-muted-foreground">{text}</p>
      {children && <div className="mt-5 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

export function LoadFailed({ message, onRetry }: { message: string; onRetry: () => void }) {
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3">
      <p className="text-muted-foreground">{message}</p>
      <Button variant="outline" className="h-10 px-3" onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}

export function Loading() {
  return (
    <p role="status" className="text-sm text-muted-foreground motion-safe:animate-pulse">
      Loading…
    </p>
  );
}

export function MemoryLoading() {
  return (
    <main className="flex flex-1 items-center justify-center">
      <Loading />
    </main>
  );
}

export function Problem({ children }: { children: ReactNode }) {
  return children ? (
    <p role="alert" className="text-sm text-destructive">
      {children}
    </p>
  ) : null;
}

/** A labelled input. `children` gets the id that ties the two together. */
export function Field({ label, hint, children }: { label: string; hint?: string; children: (id: string) => ReactNode }) {
  const id = useId();
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children(id)}
      {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

/** Runs one change at a time and keeps what went wrong, to show beside the button. */
export function useChange() {
  const [isBusy, setIsBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  // State changes only on the next render, and a second click can come before it.
  const isRunning = useRef(false);

  /** True when it worked. */
  async function run(change: () => Promise<unknown>): Promise<boolean> {
    if (isRunning.current) return false;
    isRunning.current = true;
    setIsBusy(true);
    setProblem(null);
    try {
      await change();
      return true;
    } catch (error) {
      setProblem(messageOf(error));
      return false;
    } finally {
      isRunning.current = false;
      setIsBusy(false);
    }
  }

  return { isBusy, problem, setProblem, run };
}

const backdrop =
  "fixed inset-0 z-40 bg-black/70 transition-opacity duration-200 data-ending-style:opacity-0 data-starting-style:opacity-0";
const popup =
  "fixed top-1/2 left-1/2 z-50 max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] -translate-1/2 overflow-y-auto rounded-2xl border bg-popover p-5 shadow-2xl outline-none transition duration-200 data-ending-style:scale-97 data-ending-style:opacity-0 data-starting-style:scale-97 data-starting-style:opacity-0";

export function Sheet({ isOpen, onClose, title, text, children }: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  text?: string;
  children: ReactNode;
}) {
  return (
    <Dialog.Root open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Backdrop className={backdrop} />
        <Dialog.Popup className={popup}>
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <Dialog.Title className="text-lg font-semibold tracking-tight">{title}</Dialog.Title>
              {text && <Dialog.Description className="mt-1 text-sm text-muted-foreground">{text}</Dialog.Description>}
            </div>
            <Dialog.Close render={<Button variant="ghost" size="icon-lg" aria-label="Close" />}>
              <X aria-hidden="true" />
            </Dialog.Close>
          </div>
          {children}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/** Asks before something that can't be undone, or that someone else will notice. */
export function Confirm({ isOpen, onClose, title, text, action, onConfirm }: {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  text: string;
  action: string;
  onConfirm: () => Promise<unknown>;
}) {
  const { isBusy, problem, setProblem, run } = useChange();
  const close = () => {
    setProblem(null);
    onClose();
  };
  return (
    <AlertDialog.Root open={isOpen} onOpenChange={(open) => !open && !isBusy && close()}>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className={backdrop} />
        <AlertDialog.Popup className={cn(popup, "w-[min(26rem,calc(100vw-2rem))]")}>
          <AlertDialog.Title className="text-lg font-semibold tracking-tight">{title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-1 mb-5 text-sm text-muted-foreground wrap-anywhere">
            {text}
          </AlertDialog.Description>
          <Problem>{problem}</Problem>
          <div className="mt-2 flex justify-end gap-2">
            <AlertDialog.Close disabled={isBusy} render={<Button variant="outline" className="h-10 px-4" />}>
              Cancel
            </AlertDialog.Close>
            <Button
              variant="destructive"
              className="h-10 px-4"
              disabled={isBusy}
              onClick={async () => {
                if (await run(onConfirm)) close();
              }}
            >
              {isBusy ? "One moment…" : action}
            </Button>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
