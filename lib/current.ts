"use client";
import { useCallback, useEffect, useState } from "react";
import type { Round } from "./broiler";

// الدورة المختارة (في الشريط اللي فوق) — نفس الاختيار في كل الصفحات
const KEY = "anbar.round";
const EVT = "anbar:round";

export function useCurrentRound(rounds: Round[]) {
  const [id, setId] = useState<string | null>(null);
  useEffect(() => {
    const read = () => { try { setId(localStorage.getItem(KEY)); } catch {} };
    read();
    window.addEventListener(EVT, read);
    return () => window.removeEventListener(EVT, read);
  }, []);
  const pick = useCallback((rid: string) => {
    try { localStorage.setItem(KEY, rid); } catch {}
    window.dispatchEvent(new Event(EVT));
  }, []);
  // المختارة، أو أول دورة شغالة، أو أي دورة
  const round = rounds.find((r) => r.id === id) ?? rounds.find((r) => !r.endedOn) ?? rounds[0];
  return { round, pick };
}

export function pickRound(rid: string) {
  try { localStorage.setItem(KEY, rid); } catch {}
  window.dispatchEvent(new Event(EVT));
}
