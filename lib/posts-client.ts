"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { useAuth } from "./auth";
import type { Post } from "./posts";

const COLS = "id, slug, title, summary, body, takeaways, tags, source_title, source_journal, source_year, source_url, status, published_at, updated_at";

export async function listPublished(): Promise<Post[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from("posts").select(COLS).eq("status", "published").order("published_at", { ascending: false });
  return error ? null : (data as Post[]);
}
export async function getPost(slug: string): Promise<Post | null> {
  if (!supabase) return null;
  const { data } = await supabase.from("posts").select(COLS).eq("slug", slug).maybeSingle();
  return (data as Post) ?? null;
}
export async function getPostById(id: string): Promise<Post | null> {
  if (!supabase) return null;
  const { data } = await supabase.from("posts").select(COLS).eq("id", id).maybeSingle();
  return (data as Post) ?? null;
}
export async function listAll(): Promise<Post[]> {
  if (!supabase) return [];
  const { data } = await supabase.from("posts").select(COLS).order("updated_at", { ascending: false });
  return (data as Post[]) ?? [];
}
export async function savePost(p: Partial<Post> & { id?: string }): Promise<{ error?: string; post?: Post }> {
  if (!supabase) return { error: "مش متاح" };
  const row: Record<string, unknown> = Object.fromEntries(Object.entries(p).filter(([, v]) => v !== undefined));
  delete row.updated_at;
  delete row.id;
  const q = p.id ? supabase.from("posts").update(row).eq("id", p.id).select(COLS).single() : supabase.from("posts").insert(row).select(COLS).single();
  const { data, error } = await q;
  if (error) {
    const m = error.message.toLowerCase();
    return { error: m.includes("duplicate") || m.includes("unique") ? "الرابط ده مستخدم في مقال تاني. غيّره." : m.includes("slug") ? "الرابط لازم يبقى حروف إنجليزي صغيرة وأرقام وشرطة بس." : m.includes("row-level") ? "مش مسموح لك تنشر. لازم تكون أدمن." : "ما اتحفظش. جرب تاني." };
  }
  return { post: data as Post };
}
export async function deletePost(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from("posts").delete().eq("id", id);
  return !error;
}

export function useIsAdmin(): boolean | null {
  const a = useAuth();
  const [ok, setOk] = useState<boolean | null>(null);
  useEffect(() => {
    if (!supabase || a.status === "local") { setOk(false); return; }
    if (a.status === "loading") return;
    if (a.status !== "signedIn") { setOk(false); return; }
    supabase.rpc("is_admin").then(({ data }) => setOk(!!data));
  }, [a.status, a.userId]);
  return ok;
}
