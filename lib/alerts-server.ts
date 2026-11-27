// بيبعت التنبيهات: إشعار على الموبايل (Web Push) + واتساب (WhatsApp Cloud API) لو مفاتيحه موجودة.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import webpush from "web-push";

export function admin(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  return url && key ? createClient(url, key, { auth: { persistSession: false } }) : null;
}

/** 01012345678 أو 201012345678 أو +20 10... ← 201012345678 */
export function egPhone(raw?: string | null): string | null {
  const d = (raw ?? "").replace(/\D/g, "");
  if (/^01[0125]\d{8}$/.test(d)) return "2" + d;
  if (/^201[0125]\d{8}$/.test(d)) return d;
  if (/^00201[0125]\d{8}$/.test(d)) return d.slice(2);
  return null;
}

let vapidReady: boolean | null = null;
function pushReady() {
  if (vapidReady != null) return vapidReady;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  vapidReady = !!(pub && priv);
  if (vapidReady) webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:anbar@example.com", pub!, priv!);
  return vapidReady;
}

export interface Msg { title: string; body: string; url?: string; tag?: string }

export function whatsappRequest(to: string, text: string, env = process.env) {
  const ver = env.WHATSAPP_API_VERSION || "v22.0";
  return {
    url: `https://graph.facebook.com/${ver}/${env.WHATSAPP_PHONE_ID}/messages`,
    init: {
      method: "POST",
      headers: { Authorization: `Bearer ${env.WHATSAPP_TOKEN}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        messaging_product: "whatsapp", to, type: "template",
        template: {
          name: env.WHATSAPP_TEMPLATE || "anbar_alert",
          language: { code: env.WHATSAPP_TEMPLATE_LANG || "ar" },
          components: [{ type: "body", parameters: [{ type: "text", text: text.replace(/\s*\n\s*/g, " · ").slice(0, 900) }] }],
        },
      }),
    },
  };
}
export const whatsappReady = () => !!(process.env.WHATSAPP_TOKEN && process.env.WHATSAPP_PHONE_ID);

/** ابعت لكل الناس في المزرعة (ماعدا exceptUser) */
export async function sendToFarm(db: SupabaseClient, farmId: string, msg: Msg, exceptUser?: string) {
  const { data: members } = await db.from("members").select("user_id, phone, alerts").eq("farm_id", farmId);
  const targets = (members ?? []).filter((m: any) => m.alerts !== false && m.user_id !== exceptUser);
  let push = 0, wa = 0;
  if (pushReady() && targets.length) {
    const { data: subs } = await db.from("push_subs").select("endpoint, keys, user_id").in("user_id", targets.map((t: any) => t.user_id));
    await Promise.all((subs ?? []).map(async (s: any) => {
      try {
        await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify(msg), { TTL: 6 * 3600 });
        push++;
      } catch (e: any) {
        if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint);
      }
    }));
  }
  if (whatsappReady()) {
    for (const t of targets) {
      const to = egPhone(t.phone);
      if (!to) continue;
      const { url, init } = whatsappRequest(to, `${msg.title}\n${msg.body}`);
      try { const r = await fetch(url, { ...init, signal: AbortSignal.timeout(8000) }); if (r.ok) wa++; else console.error("whatsapp", r.status, await r.text()); } catch (e) { console.error("whatsapp", e); }
    }
  }
  return { push, wa, people: targets.length };
}

/** مرة واحدة بس لكل مفتاح */
export async function once(db: SupabaseClient, key: string, farmId: string): Promise<boolean> {
  const { error } = await db.from("sent_alerts").insert({ key, farm_id: farmId });
  return !error;
}
