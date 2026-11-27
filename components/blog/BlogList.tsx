"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { listPublished, useIsAdmin } from "@/lib/posts-client";
import { TAGS, type Post } from "@/lib/posts";
import { PostCard } from "./PostCard";

export function BlogList() {
  const [posts, setPosts] = useState<Post[] | null | undefined>(undefined);
  const [tag, setTag] = useState<string | null>(null);
  const admin = useIsAdmin();
  useEffect(() => { listPublished().then(setPosts); }, []);
  const used = TAGS.filter((t) => posts?.some((p) => p.tags.includes(t)));
  const shown = (posts ?? []).filter((p) => !tag || p.tags.includes(tag));

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="space-y-1">
        <h1 className="text-[26px] font-bold leading-tight">من البحث للعنبر</h1>
        <p className="text-on-surface-variant">ملخصات أبحاث الدواجن بالعربي البسيط: البحث قال إيه، وتعمل إيه في عنبرك.</p>
      </div>
      {admin && <Link href="/admin/blog" className="btn btn-outlined w-full"><Icon name="edit" size={20} /> اكتب مقال أو عدّل</Link>}
      {used.length > 1 && (
        <div className="flex flex-wrap gap-2">
          <button className="chip" aria-pressed={!tag} onClick={() => setTag(null)}>الكل</button>
          {used.map((t) => <button key={t} className="chip" aria-pressed={tag === t} onClick={() => setTag(t)}>{t}</button>)}
        </div>
      )}
      {posts === undefined ? (
        <div className="space-y-3" aria-busy="true">{[0, 1, 2].map((i) => <div key={i} className="card h-36 animate-pulse bg-surface-mid" />)}</div>
      ) : shown.length === 0 ? (
        <div className="rounded-xl border border-dashed border-outline-variant p-8 text-center">
          <Icon name="menu_book" size={40} className="text-primary/40" />
          <p className="mt-2 font-semibold">لسه مفيش مقالات</p>
          <p className="text-sm text-on-surface-variant">أول ما ننشر ملخص بحث هيظهر هنا.</p>
        </div>
      ) : (
        <div className="space-y-3">{shown.map((p) => <PostCard key={p.id} p={p} />)}</div>
      )}
    </div>
  );
}
