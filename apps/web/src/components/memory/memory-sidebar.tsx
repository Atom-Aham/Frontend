"use client";

import { useEffect, useRef, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Folder, Inbox, LayoutGrid, Plug, Settings, UserRound, Users } from "lucide-react";
import { Logo } from "@/components/atom/logo";
import { signOut } from "@/lib/memory/client";
import { ACCOUNT_PATH, CONNECT_PATH, INBOX_PATH, MEMORY_PATH, projectPath } from "@/lib/paths";
import { cn } from "@/lib/utils";
import { useMemory, waitingCount } from "./memory-context";

/** On small screens this becomes a top bar, with the links in a row. */
export function MemorySidebar() {
  const path = usePathname();
  const { account, projects, inbox } = useMemory();
  const list = useRef<HTMLElement>(null);
  const waiting = waitingCount(inbox);

  // On a phone the list scrolls sideways, so bring the open one into view.
  useEffect(() => {
    const active = list.current?.querySelector<HTMLElement>("[aria-current]");
    if (list.current && active) list.current.scrollLeft = active.offsetLeft - 16;
  }, [path, projects]);

  const link = (href: string, icon: ReactNode, label: string, badge?: ReactNode) => (
    <Link
      key={href}
      href={href}
      aria-current={path === href ? "page" : undefined}
      className={cn(
        "flex max-w-60 shrink-0 items-center gap-2.5 rounded-md px-3 py-3 text-sm text-muted-foreground transition-colors hover:bg-foreground/5 hover:text-foreground lg:max-w-none lg:py-2 [&_svg]:size-4 [&_svg]:shrink-0",
        path === href && "bg-foreground/8 text-foreground",
      )}
    >
      {icon}
      <span className="truncate">{label}</span>
      {badge}
    </Link>
  );

  return (
    <aside className="flex flex-wrap items-center justify-between gap-x-3 border-b bg-sidebar px-4 pt-2 max-lg:edge-fade-x lg:min-h-0 lg:flex-col lg:flex-nowrap lg:items-stretch lg:justify-start lg:gap-5 lg:border-r lg:border-b-0 lg:p-4 lg:edge-fade-y">
      <Link href="/" aria-label="ATOM, front page" className="inline-flex min-h-11 items-center rounded-md lg:px-1">
        <Logo />
      </Link>
      <nav
        ref={list}
        aria-label="Memory"
        className="relative order-last flex w-full min-w-0 gap-1 overflow-x-auto py-1 max-lg:pr-12 max-lg:[mask-image:linear-gradient(to_right,black_calc(100%-3rem),transparent)] lg:order-none lg:min-h-0 lg:flex-1 lg:flex-col lg:overflow-x-hidden lg:overflow-y-auto lg:py-0"
      >
        {link(MEMORY_PATH, <LayoutGrid aria-hidden="true" />, "Overview")}
        {link(
          INBOX_PATH,
          <Inbox aria-hidden="true" />,
          "Inbox",
          waiting > 0 && (
            <span className="ml-auto rounded-full bg-primary px-1.5 text-xs leading-5 font-medium text-primary-foreground">
              {waiting}
              <span className="sr-only"> waiting</span>
            </span>
          ),
        )}
        {link(CONNECT_PATH, <Plug aria-hidden="true" />, "Connect an AI")}
        {link(ACCOUNT_PATH, <Settings aria-hidden="true" />, "Account")}
        {!!projects?.owned.length && <GroupTitle>Your projects</GroupTitle>}
        {projects?.owned.map((project) =>
          link(
            projectPath(project.id),
            project.is_about_me ? <UserRound aria-hidden="true" /> : <Folder aria-hidden="true" />,
            project.name,
          ),
        )}
        {!!projects?.shared_with_me.length && <GroupTitle>Shared with you</GroupTitle>}
        {projects?.shared_with_me.map((project) =>
          link(projectPath(project.id), <Users aria-hidden="true" />, project.name),
        )}
      </nav>
      <div className="flex min-w-0 items-center gap-1 lg:justify-between">
        <p title={account?.email} className="min-w-0 truncate px-3 text-xs text-muted-foreground max-lg:hidden">
          {account?.email}
        </p>
        <button
          type="button"
          onClick={() => void signOut()}
          className="shrink-0 rounded-md px-3 py-3 text-sm text-muted-foreground transition-colors hover:text-foreground lg:py-2"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}

function GroupTitle({ children }: { children: ReactNode }) {
  return <p className="mt-5 mb-1 px-3 text-xs text-muted-foreground/70 max-lg:hidden">{children}</p>;
}
