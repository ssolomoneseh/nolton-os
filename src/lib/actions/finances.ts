"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireAdmin } from "@/lib/data/profile";
import type { Currency, InvoiceStatus } from "@/lib/types";

export interface ActionResult {
  error?: string;
}

export async function createInvoice(input: {
  client: string;
  project_id: string | null;
  amount: number;
  currency: Currency;
  issue_date: string;
  due_date: string;
  status: InvoiceStatus;
  description: string | null;
}): Promise<ActionResult> {
  const profile = await requireAdmin();
  const supabase = createClient();

  const { error } = await supabase.from("invoices").insert({
    client: input.client,
    project_id: input.project_id,
    amount: input.amount,
    currency: input.currency,
    issue_date: input.issue_date,
    due_date: input.due_date,
    status: input.status,
    description: input.description,
    created_by: profile.id,
  });

  if (error) return { error: error.message };
  revalidatePath("/finances");
  revalidatePath("/");
  return {};
}

export async function updateInvoiceStatus(
  invoiceId: string,
  status: InvoiceStatus
): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.from("invoices").update({ status }).eq("id", invoiceId);
  if (error) return { error: error.message };
  revalidatePath("/finances");
  revalidatePath("/");
  return {};
}

export async function deleteInvoice(invoiceId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.from("invoices").delete().eq("id", invoiceId);
  if (error) return { error: error.message };
  revalidatePath("/finances");
  revalidatePath("/");
  return {};
}

export async function createExpense(input: {
  description: string;
  category: string;
  amount: number;
  currency: Currency;
  date: string;
}): Promise<ActionResult> {
  const profile = await requireAdmin();
  const supabase = createClient();

  const { error } = await supabase.from("expenses").insert({
    description: input.description,
    category: input.category,
    amount: input.amount,
    currency: input.currency,
    date: input.date,
    created_by: profile.id,
  });

  if (error) return { error: error.message };
  revalidatePath("/finances");
  revalidatePath("/");
  return {};
}

export async function deleteExpense(expenseId: string): Promise<ActionResult> {
  await requireAdmin();
  const supabase = createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", expenseId);
  if (error) return { error: error.message };
  revalidatePath("/finances");
  revalidatePath("/");
  return {};
}
