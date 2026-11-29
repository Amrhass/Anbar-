"use client";
import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Icon } from "@/components/Icons";
import { PostView } from "@/components/blog/PostView";
import { postDate } from "@/components/blog/PostCard";
import { useAuth } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { deletePost, getPostById, listAll, savePost, useIsAdmin } from "@/lib/posts-client";
import { TAGS, randomSlug, slugify, validSlug, type Post } from "@/lib/posts";

const DRAFT_KEY = "anbar.postdraft";
type Form = Omit<Post, "id" | "takeaways" | "source_year" | "status"> & { id?: string; takeaways: string; source_year: string; status: Post["status"] };
const empty = (): Form => ({ slug: "", title: "", summary: "", body: "", takeaways: "", tags: [], source_title: "", source_journal: "", source_year: "", source_url: "", status: "draft", published_at: null });

function AdminBlogInner() {
  const a = useAuth();
  const admin = useIsAdmin();
  const params = useSearchParams();
  const id = params.get("id");
  const isNew = params.get("new") === "1";

  if (!a.cloud) return <Notice title="المقالات محتاجة الحسابات تشتغل" text="شغّل Supabase الأول (الخطوات اللي في الـ README)، وبعدين ارجع هنا." />;
  if (admin === null) return <div className="h-[40vh]" aria-busy="true" />;
  if (!admin) {
    return (
      <Notice title="الصفحة دي للأدمن بس" text={a.status === "signedIn" ? "حسابك مش أدمن. صاحب الموقع يضيفك من Supabase." : "ادخل بحساب الأدمن الأول."}>
        {a.status !== "signedIn" && <Link href="/login" className="btn btn-primary">ادخل</Link>}
      </Notice>
    );
  }
  return id || isNew ? <Editor id={id} /> : <AdminList />;
}

export default function AdminBlog() {
  return <Suspense fallback={<div className="h-[40vh]" aria-busy="true" />}><AdminBlogInner /></Suspense>;
}

function Notice({ title, text, children }: { title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md space-y-3 py-10 text-center">
      <Icon name="lock" size={36} className="text-on-surface-variant" />
      <h1 className="text-xl font-bold">{title}</h1>
      <p className="text-on-surface-variant">{text}</p>
      {children}
    </div>
  );
}

function AdminList() {
  const [posts, setPosts] = useState<Post[] | null>(null);
  useEffect(() => { listAll().then(setPosts); }, []);
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-[26px] font-bold">المقالات</h1>
        <Link href="/admin/blog?new=1" className="btn btn-primary"><Icon name="add" size={20} /> مقال جديد</Link>
      </div>
      {posts === null ? <div className="card h-32 animate-pulse bg-surface-mid" aria-busy="true" /> : posts.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant p-8 text-center">
          <Icon name="edit" size={36} className="text-primary/40" />
          <p className="mt-2 font-semibold">لسه ما كتبتش مقالات</p>
          <p className="text-sm text-on-surface-variant">اكتب أول ملخص بحث، واحفظه مسودة لحد ما تخلّصه.</p>
        </div>
      ) : (
        <ul className="card divide-y divide-outline-variant overflow-hidden">
          {posts.map((p) => (
            <li key={p.id}>
              <Link href={`/admin/blog?id=${p.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-surface-low">
                <span className="flex-1">
                  <span className="block font-semibold leading-snug">{p.title}</span>
                  <span className="num block text-xs text-on-surface-variant">{p.status === "published" ? `منشور ${postDate(p.published_at)}` : `مسودة · آخر تعديل ${postDate(p.updated_at)}`}</span>
                </span>
                <span className={`pill ${p.status === "published" ? "" : "bg-tertiary-container text-tertiary"}`}>{p.status === "published" ? "منشور" : "مسودة"}</span>
                <Icon name="chevron_left" className="text-on-surface-variant" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Link href="/blog" className="btn btn-text w-full">شوف المقالات زي ما الناس شايفاها</Link>
      <Link href="/admin" className="btn btn-text w-full">لوحة الأدمن</Link>
    </div>
  );
}

function Editor({ id }: { id: string | null }) {
  const router = useRouter();
  const [f, setF] = useState<Form | null>(null);
  const [slugTouched, setSlugTouched] = useState(false);
  const [preview, setPreview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notify, setNotify] = useState(true);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    if (id) {
      getPostById(id).then((p) => {
        if (!p) { setMsg({ ok: false, text: "المقال ده مش موجود." }); return; }
        setF({ ...p, takeaways: p.takeaways.join("\n"), source_year: p.source_year ? String(p.source_year) : "", source_title: p.source_title ?? "", source_journal: p.source_journal ?? "", source_url: p.source_url ?? "" });
        setSlugTouched(true);
      });
    } else {
      let saved: Form | null = null;
      try { saved = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null"); } catch {}
      setF(saved ?? empty());
    }
  }, [id]);

  // المقال الجديد بيتحفظ على الموبايل وانت بتكتب، عشان ما يضيعش
  useEffect(() => { if (f && !f.id) { try { localStorage.setItem(DRAFT_KEY, JSON.stringify(f)); } catch {} } }, [f]);

  if (!f) return msg ? <Notice title="مش لاقيه" text={msg.text} /> : <div className="h-[40vh]" aria-busy="true" />;

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setMsg(null);
    setF((old) => {
      const next = { ...old!, [k]: v };
      if (!slugTouched && !old!.id && (k === "source_title" || k === "title")) next.slug = slugify(String(next.source_title || "")) || old!.slug;
      return next;
    });
  };
  const toPost = (status: Post["status"]): Partial<Post> => ({
    id: f.id, slug: f.slug || randomSlug(), title: f.title.trim(), summary: f.summary.trim(), body: f.body,
    takeaways: f.takeaways.split("\n").map((x) => x.replace(/^[-*•]\s*/, "").trim()).filter(Boolean),
    tags: f.tags, source_title: f.source_title?.trim() || null, source_journal: f.source_journal?.trim() || null,
    source_year: Number(f.source_year) || null, source_url: f.source_url?.trim() || null, status,
  });
  const problems = (status: Post["status"]) => {
    const p: string[] = [];
    if (f.title.trim().length < 3) p.push("اكتب عنوان.");
    if (f.slug && !validSlug(f.slug)) p.push("الرابط لازم يبقى حروف إنجليزي صغيرة وأرقام وشرطة بس.");
    if (f.source_url && !/^https?:\/\//.test(f.source_url.trim())) p.push("رابط البحث لازم يبدأ بـ https://");
    if (status === "published") {
      if (f.summary.trim().length < 20) p.push("اكتب ملخص قصير (سطر أو اتنين) قبل النشر.");
      if (f.body.trim().length < 80) p.push("نص المقال قصير أوي للنشر.");
    }
    return p;
  };
  const save = async (status: Post["status"]) => {
    const p = problems(status);
    if (p.length) { setMsg({ ok: false, text: p.join(" ") }); return; }
    setBusy(true);
    const r = await savePost(toPost(status));
    setBusy(false);
    if (r.error || !r.post) { setMsg({ ok: false, text: r.error ?? "ما اتحفظش." }); return; }
    if (!f.id) { try { localStorage.removeItem(DRAFT_KEY); } catch {} }
    setF({ ...f, id: r.post.id, slug: r.post.slug, status: r.post.status, published_at: r.post.published_at });
    setSlugTouched(true);
    let text = status === "published" ? "اتنشر. الناس تقدر تشوفه دلوقتي." : "اتحفظ مسودة. محدش شايفه غيرك.";
    if (status === "published" && f.status !== "published" && notify && supabase) {
      try {
        const { data: { session } } = await supabase.auth.getSession();
        const res = await fetch("/api/notify-article", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session?.access_token ?? ""}` }, body: JSON.stringify({ postId: r.post.id }) });
        const j = await res.json().catch(() => ({}));
        if (j.sent) text += ` اتبعت إشعار لـ ${j.push} موبايل.`;
        else if (j.reason === "already") text += " الإشعار اتبعت قبل كده.";
        else text += " الإشعار ما اتبعتش.";
      } catch { text += " الإشعار ما اتبعتش."; }
    }
    setMsg({ ok: true, text });
    if (!id) router.replace(`/admin/blog?id=${r.post.id}`);
  };
  const remove = async () => {
    if (!f.id || !confirm("تمسح المقال ده نهائياً؟")) return;
    if (await deletePost(f.id)) router.replace("/admin/blog");
  };
  const published = f.status === "published";

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <div className="flex items-center justify-between gap-2">
        <Link href="/admin/blog" className="inline-flex items-center gap-1 text-sm text-on-surface-variant"><Icon name="arrow_forward" size={18} /> كل المقالات</Link>
        <div className="flex gap-2" role="tablist">
          <button role="tab" aria-selected={!preview} className="chip" aria-pressed={!preview} onClick={() => setPreview(false)}>كتابة</button>
          <button role="tab" aria-selected={preview} className="chip" aria-pressed={preview} onClick={() => setPreview(true)}>معاينة</button>
        </div>
      </div>

      {preview ? (
        <div className="card p-4"><PostView preview={{ ...(toPost(f.status) as Post), id: f.id ?? "x", published_at: f.published_at, takeaways: toPost(f.status).takeaways!, tags: f.tags }} /></div>
      ) : (
        <>
          <section className="card space-y-4 p-4">
            <h2 className="font-bold">المقال</h2>
            <div>
              <label className="label" htmlFor="pt">العنوان</label>
              <input id="pt" className="field text-lg font-semibold" value={f.title} onChange={(e) => set("title", e.target.value)} placeholder="مثلاً: إمتى تحصّن جمبورو؟ بحث على 40 مزرعة" />
            </div>
            <div>
              <label className="label" htmlFor="ps">ملخص قصير (بيظهر في القايمة وعلى واتساب)</label>
              <textarea id="ps" rows={2} className="field" value={f.summary} onChange={(e) => set("summary", e.target.value)} placeholder="البحث لقى إن..." />
            </div>
            <div>
              <span className="label">الموضوع</span>
              <div className="flex flex-wrap gap-2">
                {TAGS.map((t) => <button key={t} type="button" className="chip" aria-pressed={f.tags.includes(t)} onClick={() => set("tags", f.tags.includes(t) ? f.tags.filter((x) => x !== t) : [...f.tags, t])}>{t}</button>)}
              </div>
            </div>
            <div>
              <label className="label" htmlFor="pk">الخلاصة للمربي (كل نقطة في سطر)</label>
              <textarea id="pk" rows={3} className="field" value={f.takeaways} onChange={(e) => set("takeaways", e.target.value)} placeholder={"حصّن جمبورو بين يوم 14 و18\nقيس مناعة الأمهات لو تقدر"} />
            </div>
            <div>
              <label className="label" htmlFor="pb">نص المقال</label>
              <textarea id="pb" rows={14} className="field leading-relaxed" value={f.body} onChange={(e) => set("body", e.target.value)} placeholder={"## البحث عمل إيه\nكتب هنا...\n\n## لقوا إيه\n- نقطة\n- نقطة"} />
              <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-on-surface-variant">
                <li><code dir="ltr" className="rounded bg-surface-mid px-1">##</code> في أول السطر = عنوان</li>
                <li><code dir="ltr" className="rounded bg-surface-mid px-1">-</code> في أول السطر = نقطة</li>
                <li><code dir="ltr" className="rounded bg-surface-mid px-1">**كلمة**</code> = خط تقيل</li>
                <li><code dir="ltr" className="rounded bg-surface-mid px-1">&gt;</code> في أول السطر = ملحوظة مهمة</li>
                <li className="col-span-2">سطر فاضي بين كل فقرة والتانية</li>
              </ul>
            </div>
          </section>

          <section className="card space-y-4 p-4">
            <h2 className="font-bold">البحث الأصلي</h2>
            <div>
              <label className="label" htmlFor="st">اسم البحث</label>
              <input id="st" dir="auto" className="field" value={f.source_title ?? ""} onChange={(e) => set("source_title", e.target.value)} placeholder="Title of the paper" />
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-2">
                <label className="label" htmlFor="sj">المجلة</label>
                <input id="sj" dir="auto" className="field" value={f.source_journal ?? ""} onChange={(e) => set("source_journal", e.target.value)} placeholder="Poultry Science" />
              </div>
              <div>
                <label className="label" htmlFor="sy">السنة</label>
                <input id="sy" inputMode="numeric" className="field num" value={f.source_year} onChange={(e) => set("source_year", e.target.value.replace(/\D/g, "").slice(0, 4))} />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="su">الرابط (DOI أو صفحة البحث)</label>
              <input id="su" dir="ltr" inputMode="url" className="field text-left" value={f.source_url ?? ""} onChange={(e) => set("source_url", e.target.value)} placeholder="https://doi.org/..." />
            </div>
            <div>
              <label className="label" htmlFor="sl">رابط المقال في عنبر</label>
              <div className="flex items-center gap-2" dir="ltr">
                <span className="text-sm text-on-surface-variant">/blog/</span>
                <input id="sl" dir="ltr" className="field flex-1 text-left" value={f.slug} onChange={(e) => { setSlugTouched(true); set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-").replace(/-+/g, "-")); }} placeholder="يتعمل لوحده" />
              </div>
              <p className="mt-1 text-xs text-on-surface-variant">بيتعمل لوحده من اسم البحث. لو سبته فاضي هيتعمل رابط عشوائي.</p>
            </div>
          </section>
        </>
      )}

      <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notify} onChange={(e) => setNotify(e.target.checked)} /> ابعت إشعار للناس أول ما تنشر المقال (مرة واحدة بس)</label>

      {msg && <p className={`banner ${msg.ok ? "banner-info" : "banner-error"}`} role="status">{msg.text}</p>}

      <div className="sticky bottom-4 z-10 flex flex-wrap gap-2 rounded-xl border border-outline-variant bg-surface p-2 shadow-lg">
        <button className="btn btn-primary flex-1" disabled={busy} onClick={() => save("published")}>
          <Icon name="check_circle" size={20} /> {published ? "حدّث المنشور" : "انشر"}
        </button>
        <button className="btn btn-ghost" disabled={busy} onClick={() => save("draft")}>{published ? "رجّعه مسودة" : "احفظ مسودة"}</button>
        {published && <Link href={`/blog/${f.slug}`} className="btn btn-text">شوفه</Link>}
        {f.id && <button className="btn btn-text text-error" onClick={remove} aria-label="امسح المقال"><Icon name="delete" size={20} /></button>}
      </div>
    </div>
  );
}
