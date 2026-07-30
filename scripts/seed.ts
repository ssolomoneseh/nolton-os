/**
 * Seeds a fresh Supabase project with demo data:
 * one admin, one team member, two projects with tasks, one invoice
 * (plus a meeting, a goal, and a note so every module has something to show).
 *
 * Usage: npm run seed
 * Requires NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, and the
 * SEED_* variables from .env.local (see .env.example).
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";

config({ path: ".env.local" });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey) {
  console.error(
    "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY. Copy .env.example to .env.local and fill them in first."
  );
  process.exit(1);
}

const adminEmail = process.env.SEED_ADMIN_EMAIL || "admin@noltonafrica.com";
const adminPassword = process.env.SEED_ADMIN_PASSWORD || "ChangeMe123!";
const memberEmail = process.env.SEED_MEMBER_EMAIL || "chantal@noltonafrica.com";
const memberPassword = process.env.SEED_MEMBER_PASSWORD || "ChangeMe123!";

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

async function getOrCreateUser(email: string, password: string, fullName: string, role: "admin" | "member") {
  const { data: created, error } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name: fullName, role },
  });

  if (created?.user) return created.user.id;

  if (error && !error.message.toLowerCase().includes("already registered")) {
    throw error;
  }

  // User already exists — look it up.
  const { data: list, error: listError } = await supabase.auth.admin.listUsers();
  if (listError) throw listError;
  const existing = list.users.find((u) => u.email === email);
  if (!existing) throw new Error(`Could not find or create user ${email}`);
  return existing.id;
}

async function main() {
  console.log("Seeding Nolton.OS demo data…");

  const adminId = await getOrCreateUser(adminEmail, adminPassword, "Amara Nolton", "admin");
  const memberId = await getOrCreateUser(memberEmail, memberPassword, "Chantal Nwosu", "member");
  console.log(`Admin: ${adminEmail} / ${adminPassword}`);
  console.log(`Member: ${memberEmail} / ${memberPassword}`);

  await supabase
    .from("profiles")
    .update({ title: "Managing Director", focus_areas: ["Strategy", "Governance"] })
    .eq("id", adminId);
  await supabase
    .from("profiles")
    .update({ title: "Senior Consultant", focus_areas: ["Market Entry", "Public Sector"] })
    .eq("id", memberId);

  const today = new Date();
  const iso = (daysFromNow: number) => {
    const d = new Date(today);
    d.setDate(d.getDate() + daysFromNow);
    return d.toISOString().slice(0, 10);
  };

  // --- Project 1: Active, led by the team member ---
  const { data: project1, error: p1Error } = await supabase
    .from("projects")
    .insert({
      name: "Client X Market Entry Strategy",
      client: "Client X Holdings",
      status: "Active",
      lead_id: memberId,
      start_date: iso(-30),
      end_date: iso(60),
      description: "Pan-African market entry strategy and go-to-market plan for Client X's expansion into West Africa.",
      created_by: adminId,
    })
    .select("id")
    .single();
  if (p1Error) throw p1Error;

  await supabase.from("project_members").insert([
    { project_id: project1.id, user_id: memberId },
    { project_id: project1.id, user_id: adminId },
  ]);

  await supabase.from("project_financials").insert({
    project_id: project1.id,
    contract_value: 85000,
    currency: "USD",
  });

  await supabase.from("tasks").insert([
    {
      project_id: project1.id,
      title: "Draft market sizing report",
      description: "Estimate TAM/SAM/SOM for target markets.",
      assignee_id: memberId,
      due_date: iso(3),
      priority: "High",
      status: "In Progress",
      workstream: "Phase 1: Research",
      is_deliverable: true,
      created_by: adminId,
    },
    {
      project_id: project1.id,
      title: "Stakeholder interview schedule",
      assignee_id: memberId,
      due_date: iso(-2),
      priority: "Med",
      status: "Done",
      workstream: "Phase 1: Research",
      is_deliverable: false,
      created_by: adminId,
    },
    {
      project_id: project1.id,
      title: "Competitive landscape analysis",
      assignee_id: adminId,
      due_date: iso(10),
      priority: "Med",
      status: "To Do",
      workstream: "Phase 2: Analysis",
      is_deliverable: true,
      created_by: adminId,
    },
  ]);

  // --- Project 2: Proposal stage, led by the admin ---
  const { data: project2, error: p2Error } = await supabase
    .from("projects")
    .insert({
      name: "Ministry of Trade Advisory",
      client: "Ministry of Trade",
      status: "Proposal",
      lead_id: adminId,
      start_date: iso(14),
      end_date: iso(120),
      description: "Policy advisory engagement supporting regional trade facilitation reforms.",
      created_by: adminId,
    })
    .select("id")
    .single();
  if (p2Error) throw p2Error;

  await supabase.from("project_members").insert([{ project_id: project2.id, user_id: adminId }]);

  await supabase.from("tasks").insert([
    {
      project_id: project2.id,
      title: "Prepare proposal deck",
      assignee_id: adminId,
      due_date: iso(5),
      priority: "High",
      status: "To Do",
      workstream: null,
      is_deliverable: true,
      created_by: adminId,
    },
  ]);

  // --- Invoice ---
  await supabase.from("invoices").insert({
    client: "Client X Holdings",
    project_id: project1.id,
    amount: 25000,
    currency: "USD",
    issue_date: iso(-10),
    due_date: iso(20),
    status: "Sent",
    description: "Phase 1 — Research & discovery (30% of contract value)",
    created_by: adminId,
  });

  // --- Meeting ---
  await supabase.from("meetings").insert({
    title: "Client X — Weekly check-in",
    date: iso(2),
    start_time: "10:00:00",
    location: "Google Meet",
    agenda: "Review market sizing progress and align on stakeholder interview list.",
    project_id: project1.id,
    created_by: memberId,
  });

  // --- Goal ---
  const quarter = `Q${Math.floor(today.getMonth() / 3) + 1} ${today.getFullYear()}`;
  await supabase.from("goals").insert({
    title: "New client engagements signed",
    metric_unit: "engagements",
    target: 6,
    current_value: 2,
    quarter,
    owner_id: adminId,
    created_by: adminId,
  });

  // --- Note ---
  await supabase.from("notes").insert({
    title: "Client onboarding checklist",
    category: "SOP",
    body: "1. Send welcome email and NDA.\n2. Create project in Nolton.OS.\n3. Schedule kickoff call.\n4. Upload signed workplan and import tasks.",
    author_id: adminId,
  });

  console.log("Seed complete.");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
