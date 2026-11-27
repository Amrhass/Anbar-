"use client";
import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { PROGRAMS, type Program } from "./programs";
import type { VaccineItem } from "./broiler";

export interface CustomRow { id: string; kind: "broiler" | "layer"; name: string; when: string; source: string; source_url?: string | null; items: Omit<VaccineItem, "id">[]; published: boolean; updated_at?: string }

const CACHE = "anbar.programs";
const toProgram = (r: CustomRow): Program => ({ id: r.id, kind: r.kind, name: r.name, when: r.when, source: r.source, sourceUrl: r.source_url ?? undefined, items: r.items, custom: true });

/** البرامج الجاهزة + اللي الأدمن نشرها (ومتخزنة على الموبايل للنت المقطوع) */
export function usePrograms(): Program[] {
  const [custom, setCustom] = useState<Program[]>([]);
  useEffect(() => {
    try { setCustom(JSON.parse(localStorage.getItem(CACHE) || "[]")); } catch {}
    if (!supabase) return;
    supabase.from("custom_programs").select("id, kind, name, when, source, source_url, items, published").eq("published", true).then(({ data, error }) => {
      if (error || !data) return;
      const list = (data as CustomRow[]).map(toProgram);
      setCustom(list);
      try { localStorage.setItem(CACHE, JSON.stringify(list)); } catch {}
    });
  }, []);
  return [...PROGRAMS, ...custom];
}

export function findProgram(list: Program[], id?: string): Program | undefined {
  return list.find((p) => p.id === id);
}
export function vaccinesOf(p: Program): VaccineItem[] {
  return [...p.items].sort((a, b) => a.day - b.day).map((v, i) => ({ ...v, id: `${p.id}-${i + 1}` }));
}

// ===== للأدمن =====
export async function listCustom(): Promise<CustomRow[]> {
  if (!supabase) return [];
  const { data } = await supabase.from("custom_programs").select("*").order("updated_at", { ascending: false });
  return (data as CustomRow[]) ?? [];
}
export async function saveCustom(r: CustomRow, isNew: boolean): Promise<string | null> {
  if (!supabase) return "مش متاح";
  const row = { ...r };
  delete row.updated_at;
  const { error } = isNew ? await supabase.from("custom_programs").insert(row) : await supabase.from("custom_programs").update(row).eq("id", r.id);
  if (!error) return null;
  const m = error.message.toLowerCase();
  return m.includes("duplicate") ? "فيه برنامج بنفس الرابط." : m.includes("row-level") ? "مش مسموح لك. لازم تكون أدمن." : "ما اتحفظش. جرب تاني.";
}
export async function deleteCustom(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from("custom_programs").delete().eq("id", id);
  return !error;
}
