import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import webpush from "web-push";
import { admin, once } from "@/lib/alerts-server";

// الأدمن بس. السيرفر بيقرا المقال بنفسه ويبعت عنوانه، ومرة واحدة بس لكل مقال.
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
  const postId = String(body?.postId ?? "");
  if (!postId) return NextResponse.json({ ok: false }, { status: 400 });

  const { data: post } = await db.from("posts").select("id, slug, title, status, summary").eq("id", postId).maybeSingle();
  if (!post || post.status !== "published") return NextResponse.json({ ok: false, reason: "not published" }, { status: 404 });
  if (!(await once(db, `post:${post.id}`, null as any))) return NextResponse.json({ ok: true, sent: false, reason: "already" });

  webpush.setVapidDetails(process.env.VAPID_SUBJECT || "mailto:anbar@example.com", pub, priv);
  const sum = String((post as any).summary ?? "").trim().replace(/\s+/g, " ");
  const short = sum.length > 140 ? sum.slice(0, 137) + "..." : sum;
  const msg = JSON.stringify({ title: short ? `عنبر | ${post.title}` : "مقال جديد في عنبر", body: short || post.title, url: `/blog/${post.slug}`, tag: `post-${post.id}` });
  const { data: subs } = await db.from("push_subs").select("endpoint, keys");
  let push = 0;
  await Promise.all((subs ?? []).map(async (s: any) => {
    try { await webpush.sendNotification({ endpoint: s.endpoint, keys: s.keys }, msg, { TTL: 24 * 3600 }); push++; }
    catch (e: any) { if (e?.statusCode === 404 || e?.statusCode === 410) await db.from("push_subs").delete().eq("endpoint", s.endpoint); }
  }));
  return NextResponse.json({ ok: true, sent: true, push, total: (subs ?? []).length });
}
