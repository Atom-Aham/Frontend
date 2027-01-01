"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { SpaceScene } from "@/components/atom/space-scene";
import { ACCOUNT_PATH, CONNECT_PATH, INBOX_PATH, MEMORY_PATH } from "@/lib/paths";
import { AccountPage } from "./account-page";
import { ConnectPage } from "./connect-page";
import { InboxPage } from "./inbox-page";
import { MemoryProvider, useMemory } from "./memory-context";
import { MemorySidebar } from "./memory-sidebar";
import { OverviewPage } from "./overview-page";
import { LoadFailed, Loading } from "./parts";
import { OwnProjectPage, SharedProjectPage } from "./project-page";

/** The whole memory dashboard. It stays put while the address changes. */
export function MemoryApp() {
  return (
    <MemoryProvider>
      <main className="flex min-w-0 flex-1 flex-col lg:grid lg:h-dvh lg:flex-none lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[minmax(0,1fr)] lg:overflow-hidden">
        <SpaceScene />
        <MemorySidebar />
        <div className="min-w-0 flex-1 lg:overflow-y-auto">
          <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-8 lg:py-12">
            <CurrentPage />
          </div>
        </div>
      </main>
    </MemoryProvider>
  );
}

function CurrentPage() {
  const path = usePathname();
  const { projects, inbox, problem, reload } = useMemory();

  const id = path.startsWith("/memory/p/") ? decodeURIComponent(path.split("/")[3] ?? "") : null;
  const own = projects?.owned.find((project) => project.id === id);
  const shared = projects?.shared_with_me.find((project) => project.id === id);
  const name = own?.name ?? shared?.name;

  useEffect(() => {
    if (name) document.title = `${name} | ATOM`;
  }, [name, path]);

  // Setting up doesn't need anything loaded.
  if (path === CONNECT_PATH) return <ConnectPage />;
  if (!projects || !inbox) {
    return problem ? <LoadFailed message={problem} onRetry={() => void reload()} /> : <Loading />;
  }
  const page =
    path === ACCOUNT_PATH ? (
      <AccountPage />
    ) : path === INBOX_PATH ? (
      <InboxPage inbox={inbox} />
    ) : path === MEMORY_PATH ? (
      <OverviewPage projects={projects} />
    ) : own ? (
      <OwnProjectPage key={own.id} project={own} />
    ) : shared ? (
      <SharedProjectPage key={shared.id} project={shared} />
    ) : (
      <Missing />
    );
  return (
    <>
      {/* What is on screen stays, but it may be old. */}
      {problem && (
        <div className="mb-6">
          <LoadFailed message={problem} onRetry={() => void reload()} />
        </div>
      )}
      {page}
    </>
  );
}

function Missing() {
  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight">This project isn&apos;t here</h1>
      <p className="mt-2 text-muted-foreground">
        The link may be wrong, or its owner stopped sharing it with you.
      </p>
    </div>
  );
}
