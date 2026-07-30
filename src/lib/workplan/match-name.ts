import type { Profile } from "@/lib/types";

function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/\s+/g, " ");
}

// Best-effort match of a name as written in a workplan document to a real
// team member, so the review screen can pre-fill the assignee dropdown.
// Only ever a suggestion — the admin confirms or overrides it before import.
export function matchTeamMemberByName(
  name: string | null,
  team: Profile[]
): string | null {
  if (!name) return null;
  const target = normalize(name);
  if (!target) return null;

  const exact = team.find((p) => normalize(p.full_name) === target);
  if (exact) return exact.id;

  const firstNameMatch = team.find((p) => {
    const first = normalize(p.full_name).split(" ")[0];
    return first === target || normalize(p.full_name).split(" ")[0] === target.split(" ")[0];
  });
  if (firstNameMatch) return firstNameMatch.id;

  const partial = team.find(
    (p) => normalize(p.full_name).includes(target) || target.includes(normalize(p.full_name))
  );
  return partial ? partial.id : null;
}
