"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { supabase, CLOUD } from "./supabase";

export interface Farm { id: string; name: string; gov?: string | null; area?: string | null; invite_code: string; owner_id: string }
export interface Membership { farm: Farm; role: "owner" | "worker"; can_money: boolean; name?: string | null }
export interface Member { user_id: string; role: "owner" | "worker"; can_money: boolean; name?: string | null; phone?: string | null; alerts?: boolean }

type Status = "local" | "loading" | "signedOut" | "signedIn";
interface AuthState {
  status: Status;
  cloud: boolean;
  userId?: string;
  email?: string;
  displayName?: string;
  memberships: Membership[];
  current: Membership | null;
  farmsLoaded: boolean;
  canMoney: boolean;
  isOwner: boolean;
  guest: boolean;
  signInGoogle: (next?: string) => Promise<string | null>;
  sendEmailCode: (email: string, next?: string) => Promise<string | null>;
  verifyEmailCode: (email: string, code: string) => Promise<string | null>;
  signOut: () => Promise<void>;
  createFarm: (f: { name: string; gov?: string; area?: string; myName?: string }) => Promise<string | null>;
  joinFarm: (code: string, myName?: string) => Promise<string | null>;
  switchFarm: (id: string) => void;
  refresh: () => Promise<void>;
  continueAsGuest: () => void;
}

const Ctx = createContext<AuthState | null>(null);
const FARM_KEY = "anbar.farm";
const GUEST_KEY = "anbar.guest";

/** رسائل الأخطاء بالعربي */
export function arError(msg?: string): string {
  const m = (msg ?? "").toLowerCase();
  if (m.includes("wrong code")) return "الكود ده مش صح. اتأكد منه من صاحب المزرعة.";
  if (m.includes("expired") || m.includes("invalid") && m.includes("otp")) return "الكود غلط أو خلص وقته. اطلب كود جديد.";
  if (m.includes("rate") || m.includes("too many") || m.includes("security purposes")) return "طلبات كتير ورا بعض. استنى دقيقة وجرب تاني.";
  if (m.includes("fetch") || m.includes("network")) return "النت مقطوع. جرب تاني لما يرجع.";
  if (m.includes("email")) return "الإيميل ده مش مظبوط.";
  return "حصلت مشكلة. جرب تاني.";
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>(CLOUD ? "loading" : "local");
  const [userId, setUserId] = useState<string>();
  const [email, setEmail] = useState<string>();
  const [displayName, setDisplayName] = useState<string>();
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [farmsLoaded, setFarmsLoaded] = useState(false);
  const [currentId, setCurrentId] = useState<string | null>(null);
  const [guest, setGuest] = useState(false);

  const loadFarms = useCallback(async (uid: string) => {
    if (!supabase) return;
    const { data, error } = await supabase
      .from("members")
      .select("farm_id, role, can_money, name, farms(id, name, gov, area, invite_code, owner_id)")
      .eq("user_id", uid);
    if (error) { setFarmsLoaded(true); return; }
    const list: Membership[] = (data ?? [])
      .filter((r: any) => r.farms)
      .map((r: any) => ({ farm: Array.isArray(r.farms) ? r.farms[0] : r.farms, role: r.role, can_money: r.can_money, name: r.name }));
    setMemberships(list);
    let saved: string | null = null;
    try { saved = localStorage.getItem(FARM_KEY); } catch {}
    setCurrentId(list.find((m) => m.farm.id === saved)?.farm.id ?? list[0]?.farm.id ?? null);
    setFarmsLoaded(true);
  }, []);

  useEffect(() => {
    try { setGuest(localStorage.getItem(GUEST_KEY) === "1"); } catch {}
    if (!supabase) return;
    const apply = (session: any) => {
      if (session?.user) {
        const u = session.user;
        setUserId(u.id);
        setEmail(u.email ?? undefined);
        setDisplayName(u.user_metadata?.full_name ?? u.user_metadata?.name ?? undefined);
        setStatus("signedIn");
        try { localStorage.removeItem(GUEST_KEY); } catch {}
        setGuest(false);
        loadFarms(u.id);
      } else {
        setUserId(undefined); setMemberships([]); setFarmsLoaded(false); setCurrentId(null);
        setStatus("signedOut");
      }
    };
    supabase.auth.getSession().then(({ data }) => apply(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => apply(session));
    return () => sub.subscription.unsubscribe();
  }, [loadFarms]);

  const current = memberships.find((m) => m.farm.id === currentId) ?? null;

  const value = useMemo<AuthState>(() => ({
    status, cloud: CLOUD, userId, email, displayName, memberships, current, farmsLoaded, guest,
    canMoney: !current || current.can_money || current.role === "owner",
    isOwner: current?.role === "owner",
    async signInGoogle(next = "/start") {
      if (!supabase) return "مش متاح";
      const { error } = await supabase.auth.signInWithOAuth({ provider: "google", options: { redirectTo: `${location.origin}${next}` } });
      return error ? arError(error.message) : null;
    },
    async sendEmailCode(addr, next = "/start") {
      if (!supabase) return "مش متاح";
      const { error } = await supabase.auth.signInWithOtp({ email: addr.trim(), options: { shouldCreateUser: true, emailRedirectTo: `${location.origin}${next}` } });
      return error ? arError(error.message) : null;
    },
    async verifyEmailCode(addr, code) {
      if (!supabase) return "مش متاح";
      const { error } = await supabase.auth.verifyOtp({ email: addr.trim(), token: code.trim(), type: "email" });
      return error ? arError(error.message) : null;
    },
    async signOut() {
      await supabase?.auth.signOut();
      try { localStorage.removeItem(FARM_KEY); } catch {}
    },
    async createFarm({ name, gov, area, myName }) {
      if (!supabase || !userId) return "لازم تسجل دخول الأول";
      const { data, error } = await supabase.from("farms").insert({ name: name.trim(), gov: gov || null, area: area?.trim() || null, owner_id: userId }).select("id").single();
      if (error || !data) return arError(error?.message);
      if (myName?.trim()) await supabase.rpc("set_my_name", { f: data.id, member_name: myName.trim() });
      try { localStorage.setItem(FARM_KEY, data.id); } catch {}
      await loadFarms(userId);
      return null;
    },
    async joinFarm(code, myName) {
      if (!supabase || !userId) return "لازم تسجل دخول الأول";
      const { data, error } = await supabase.rpc("join_farm", { code: code.trim(), member_name: myName?.trim() || null });
      if (error) return arError(error.message);
      try { localStorage.setItem(FARM_KEY, String(data)); } catch {}
      await loadFarms(userId);
      return null;
    },
    switchFarm(id) {
      setCurrentId(id);
      try { localStorage.setItem(FARM_KEY, id); } catch {}
    },
    async refresh() { if (userId) await loadFarms(userId); },
    continueAsGuest() {
      try { localStorage.setItem(GUEST_KEY, "1"); } catch {}
      setGuest(true);
    },
  }), [status, userId, email, displayName, memberships, current, farmsLoaded, guest, loadFarms]);

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useAuth(): AuthState {
  const v = useContext(Ctx);
  if (!v) throw new Error("useAuth outside AuthProvider");
  return v;
}

/** الدورات بتتحفظ أونلاين لما يكون فيه حساب ومزرعة */
export function useCloudFarm(): string | null {
  const a = useAuth();
  return a.status === "signedIn" && a.current ? a.current.farm.id : null;
}
