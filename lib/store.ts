"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Round } from "./broiler";
import { supabase } from "./supabase";
import { useCloudFarm } from "./auth";

const KEY = "farmdoc.rounds.v1";
export const CASE_KEY = "farmdoc.lastCase.v1";
const cacheKey = (farm: string) => `anbar.cache.${farm}`;
const pendingKey = (farm: string) => `anbar.pending.${farm}`;

function readKey<T>(k: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(k);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function writeKey(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch {}
}
// كل نسخة من useRounds في الصفحة بتسمع للتانية
const EVT = "anbar:rounds";
const announce = () => { try { window.dispatchEvent(new Event(EVT)); } catch {} };

/** الدورات المحفوظة على الموبايل ده (من غير حساب) */
export function localRounds(): Round[] { return readKey<Round[]>(KEY, []); }
export function clearLocalRounds() {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) localStorage.setItem(KEY + ".uploaded", raw);
    localStorage.removeItem(KEY);
  } catch {}
}

const byStart = (a: Round, b: Round) => b.startDate.localeCompare(a.startDate);

/** ارفع الدورات اللي على الموبايل للمزرعة */
export async function uploadRounds(farm: string, rounds: Round[]): Promise<boolean> {
  if (!supabase || rounds.length === 0) return true;
  const { error } = await supabase.from("rounds").upsert(rounds.map((r) => ({ id: r.id, farm_id: farm, data: r })));
  return !error;
}

export type SyncState = "local" | "synced" | "saving" | "offline";

export function useRounds() {
  const farm = useCloudFarm();
  const [rounds, setRounds] = useState<Round[]>([]);
  const [ready, setReady] = useState(false);
  const [sync, setSync] = useState<SyncState>("local");
  const farmRef = useRef(farm);
  farmRef.current = farm;

  // تسجيلات ما وصلتش (النت كان مقطوع)
  const flush = useCallback(async () => {
    const f = farmRef.current;
    if (!f || !supabase) return;
    const pending = readKey<Record<string, Round | null>>(pendingKey(f), {});
    const ids = Object.keys(pending);
    if (!ids.length) { setSync("synced"); return; }
    setSync("saving");
    for (const id of ids) {
      const r = pending[id];
      const { error } = r
        ? await supabase.from("rounds").upsert({ id, farm_id: f, data: r })
        : await supabase.from("rounds").delete().eq("id", id).eq("farm_id", f);
      if (error) { setSync("offline"); return; }
      const now = readKey<Record<string, Round | null>>(pendingKey(f), {});
      if (JSON.stringify(now[id]) === JSON.stringify(r)) { delete now[id]; writeKey(pendingKey(f), now); }
    }
    setSync("synced");
  }, []);

  const pull = useCallback(async () => {
    const f = farmRef.current;
    if (!f || !supabase) return;
    const { data, error } = await supabase.from("rounds").select("data").eq("farm_id", f);
    if (error) { setSync("offline"); return; }
    const pending = readKey<Record<string, Round | null>>(pendingKey(f), {});
    const map = new Map<string, Round>((data ?? []).map((x: any) => [x.data.id, x.data as Round]));
    for (const [id, r] of Object.entries(pending)) r ? map.set(id, r) : map.delete(id);
    const list = [...map.values()].sort(byStart);
    setRounds(list);
    writeKey(cacheKey(f), list);
    announce();
  }, []);

  // لما نسخة تانية تغيّر، اقرا من الكاش
  useEffect(() => {
    const on = () => setRounds(farmRef.current ? readKey<Round[]>(cacheKey(farmRef.current), []) : localRounds());
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, []);

  useEffect(() => {
    if (!farm) {
      setRounds(localRounds());
      setSync("local");
      setReady(true);
      return;
    }
    setRounds(readKey<Round[]>(cacheKey(farm), []));
    setReady(true);
    flush().then(pull);
    const again = () => { flush().then(pull); };
    window.addEventListener("focus", again);
    window.addEventListener("online", again);
    return () => { window.removeEventListener("focus", again); window.removeEventListener("online", again); };
  }, [farm, flush, pull]);

  const upsert = useCallback((r: Round) => {
    const f = farmRef.current;
    if (!f) {
      const cur = localRounds();
      const i = cur.findIndex((x) => x.id === r.id);
      if (i >= 0) cur[i] = r; else cur.unshift(r);
      writeKey(KEY, cur);
      setRounds(cur);
      announce();
      return;
    }
    const prev = readKey<Round[]>(cacheKey(f), []);
    const next = prev.some((x) => x.id === r.id) ? prev.map((x) => (x.id === r.id ? r : x)) : [r, ...prev].sort(byStart);
    writeKey(cacheKey(f), next);
    setRounds(next);
    const p = readKey<Record<string, Round | null>>(pendingKey(f), {});
    p[r.id] = r;
    writeKey(pendingKey(f), p);
    announce();
    flush();
  }, [flush]);

  const remove = useCallback((id: string) => {
    const f = farmRef.current;
    if (!f) {
      const cur = localRounds().filter((r) => r.id !== id);
      writeKey(KEY, cur);
      setRounds(cur);
      announce();
      return;
    }
    const next = readKey<Round[]>(cacheKey(f), []).filter((x) => x.id !== id);
    writeKey(cacheKey(f), next);
    setRounds(next);
    const p = readKey<Record<string, Round | null>>(pendingKey(f), {});
    p[id] = null;
    writeKey(pendingKey(f), p);
    announce();
    flush();
  }, [flush]);

  return { rounds, ready, upsert, remove, sync, cloud: !!farm };
}

/** آخر حالة اتشخصت، عشان تتبعت للدكتور على واتساب */
export function saveCase(summary: string) {
  try { localStorage.setItem(CASE_KEY, JSON.stringify({ summary, at: Date.now() })); } catch {}
}
export function loadCase(): { summary: string; at: number } | null {
  try {
    const raw = localStorage.getItem(CASE_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}
