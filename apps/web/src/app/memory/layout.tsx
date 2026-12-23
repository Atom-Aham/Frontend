import { Suspense } from "react";
import { MemoryApp } from "@/components/memory/memory-app";
import { MemoryLoading } from "@/components/memory/parts";

/** The dashboard lives here, not in the pages, so it survives a change of address. */
export default function MemoryLayout({ children }: LayoutProps<"/memory">) {
  return (
    <>
      <Suspense fallback={<MemoryLoading />}>
        <MemoryApp />
      </Suspense>
      {children}
    </>
  );
}
