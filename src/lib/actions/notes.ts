"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentProfile } from "@/lib/data/profile";
import type { NoteCategory } from "@/lib/types";

export interface ActionResult {
  error?: string;
}

export async function createNote(input: {
  title: string;
  category: NoteCategory;
  body: string;
}): Promise<ActionResult> {
  const profile = await getCurrentProfile();
  if (input.category === "Client intel" && profile.role !== "admin") {
    return { error: "Only admins can create Client intel notes." };
  }

  const supabase = createClient();
  const { error } = await supabase.from("notes").insert({
    title: input.title,
    category: input.category,
    body: input.body,
    author_id: profile.id,
  });

  if (error) return { error: error.message };
  revalidatePath("/notes");
  return {};
}

export async function updateNote(
  noteId: string,
  input: { title: string; category: NoteCategory; body: string }
): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase
    .from("notes")
    .update({ ...input, updated_at: new Date().toISOString() })
    .eq("id", noteId);

  if (error) return { error: error.message };
  revalidatePath("/notes");
  return {};
}

export async function deleteNote(noteId: string): Promise<ActionResult> {
  const supabase = createClient();
  const { error } = await supabase.from("notes").delete().eq("id", noteId);
  if (error) return { error: error.message };
  revalidatePath("/notes");
  return {};
}
