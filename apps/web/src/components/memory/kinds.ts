import type { NoteKind } from "@/lib/memory/types";

export const kindNames: Record<NoteKind, { one: string; many: string }> = {
  goal: { one: "Goal", many: "Goals" },
  decision: { one: "Decision", many: "Decisions" },
  preference: { one: "Preference", many: "Preferences" },
  assumption: { one: "Assumption", many: "Assumptions" },
  fact: { one: "Fact", many: "Facts" },
  finding: { one: "Finding", many: "Findings" },
};
