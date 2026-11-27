"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { getPost, useIsAdmin } from "@/lib/posts-client";
import { readMinutes, type Post } from "@/lib/posts";
import { Prose } from "./Prose";
import { postDate } from "./PostCard";

export function PostView({ slug, preview }: { slug?: string; preview?: Post }) {
  const [post, setPost] = useState<Post | null | undefined>(preview ?? undefined);
  const admin = useIsAdmin();
  useEffect(() => { if (!preview && slug) getPost(slug).then(setPost); }, [slug, preview]);
  useEffect(() => { if (preview) setPost(preview); }, [preview]);

  if (post === undefined) return <div className="mx-auto h-[50vh] max-w-2xl animate-pulse rounded-xl bg-surface-mid" aria-busy="true" />;
  if (post === null) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-10 text-center">
        <p className="text-lg font-semibold">المقال ده مش موجود</p>
        <Link href="/blog" className="btn btn-primary">كل المقالات</Link>
      </div>
    );
  }
  const share = `${post.title}\n${typeof location !== "undefined" ? location.href : ""}`;
  return (
    <article className="mx-auto max-w-2xl space-y-6">
      {!preview && (
        <Link href="/blog" className="inline-flex items-center gap-1 text-sm text-on-surface-variant hover:text-on-surface">
          <Icon name="arrow_forward" size={18} /> كل المقالات
        </Link>
      )}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {post.status === "draft" && <span className="pill bg-tertiary-container text-tertiary">مسودة: محدش شايفها غيرك</span>}
          <span className="pill">ملخص بحث</span>
          {post.tags.map((t) => <span key={t} className="pill bg-surface-mid text-on-surface-variant">{t}</span>)}
        </div>
        <h1 className="text-[28px] font-bold leading-tight">{post.title}</h1>
        {post.summary && <p className="text-lg leading-relaxed text-on-surface-variant">{post.summary}</p>}
        <p className="num text-sm text-on-surface-variant">{postDate(post.published_at) || "لسه ما اتنشرش"} · {readMinutes(post)} دقيقة قراية</p>
      </header>

      {(post.source_title || post.source_url) && (
        <aside className="card space-y-1 p-4">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-on-surface-variant"><Icon name="science" size={18} /> البحث الأصلي</p>
          {post.source_title && <p className="font-semibold leading-snug" dir="auto">{post.source_title}</p>}
          {(post.source_journal || post.source_year) && <p className="num text-sm text-on-surface-variant" dir="auto">{[post.source_journal, post.source_year].filter(Boolean).join(" · ")}</p>}
          {post.source_url && <a href={post.source_url} target="_blank" rel="noopener noreferrer nofollow" className="inline-flex items-center gap-1 text-sm font-semibold text-primary underline">افتح البحث <Icon name="arrow_back" size={16} /></a>}
        </aside>
      )}

      {post.takeaways.length > 0 && (
        <section className="banner banner-info block space-y-2">
          <h2 className="font-bold text-on-surface">الخلاصة للمربي</h2>
          <ul className="space-y-1.5">
            {post.takeaways.map((t, i) => <li key={i} className="flex gap-2"><Icon name="check_circle" size={20} className="mt-0.5 shrink-0 text-primary" /><span className="text-on-surface">{t}</span></li>)}
          </ul>
        </section>
      )}

      <Prose body={post.body} />

      <p className="border-t border-outline-variant pt-4 text-sm text-on-surface-variant">
        ده ملخص مبسّط للبحث عشان المربي يستفيد منه. أي دوا أو تغيير في البرنامج اسأل فيه الدكتور الأول.
      </p>
      {!preview && (
        <div className="flex flex-wrap gap-2">
          <a className="btn btn-wa flex-1" href={`https://wa.me/?text=${encodeURIComponent(share)}`} target="_blank" rel="noreferrer"><Icon name="share" size={20} /> ابعته على واتساب</a>
          {admin && <Link href={`/admin/blog?id=${post.id}`} className="btn btn-ghost"><Icon name="edit" size={20} /> عدّل</Link>}
        </div>
      )}
    </article>
  );
}
