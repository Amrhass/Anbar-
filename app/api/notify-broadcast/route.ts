import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { admin, once } from "@/lib/alerts-server";

// إعلان مستقل لكل المشتركين. النص ثابت هنا في السيرفر، والأدمن بس اللي يبعته، ومرة واحدة لكل إعلان.
const ANNOUNCEMENTS: Record<string, { title: string; body: string; url: string }> = {
  "facebook-page": {
    title: "عنبر | بقى لينا صفحة على فيسبوك",
    body: "تابعنا من لينك فيسبوك اللي ضفناه تحت صفحة البداية وتحت كل مقال.",
    url: "/welcome",
  },
};

export async function POST(req: Request) {
  const db = admin();
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL, anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY, priv = process.env.VAPID_PRIVATE_KEY;
  if (!db || !url || !anon || !pub || !priv) return NextResponse.json({ ok: false, reason: "not configured" });
  const token = req.headers.get("authorization")?.replace(/^Bearer /, "");
  if (!token) return NextResponse.json({ ok: false }, { status: 401 });
  const asUser = createClient(url, anon, { auth: { persistSession: false }, global: { headers: { Authorization: `Bearer ${token}` } } });
  const { data: isAdmin } = await asUser.rpc("is_admin");
  if (!isAdmin) return NextResponse.json({ ok: false }, { status: 403 });
  let body: any;
  try { body = await req.json(); } catch { return NextResponse.json({ ok: false }, { status: 400 }); }
  const key = String(body?.key ?? "");
  const msg = ANNOUNCEMENTS[key];
  if (!msg) return NextResponse.json({ ok: false, reason: "unknown" }, { status: 400 });
  if (!(await once(db, `announce:${key}`, null as any))) return NextResponse.json({ ok: true, sent: false, reason: "already" });

  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:anbar@example.com", pub, priv);
  const { data: subs } = await db.from("push_subs").select("endpoint, keys");
  let push = 0;
  await Promise.all((subs ?? []).map(async (s: any) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, JSON.stringify({ ...msg, tag: `announce-${key}` }), { TTL: 24 * 3600 }); push++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
  }));
  return NextResponse.json({ ok: true, sent: true, push, total: (subs ?? []).length });
}
