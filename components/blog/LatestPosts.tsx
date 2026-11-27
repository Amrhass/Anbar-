"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Icon } from "@/components/Icons";
import { listPublished } from "@/lib/posts-client";
import type { Post } from "@/lib/posts";

/** آخر المقالات: بتختفي لو مفيش */
export function LatestPosts({ count = 2 }: { count?: number }) {
  const [posts, setPosts] = useState<Post[]>([]);
  useEffect(() => { listPublished().then((p) => setPosts((p ?? []).slice(0, count))); }, [count]);
  if (!posts.length) return null;
  return (
    <section className="space-y-2">
      <div className="flex items-center justify-between px-1">
        <h2 className="text-sm font-semibold text-on-surface-variant">من البحث للعنبر</h2>
        <Link href="/blog" className="text-sm font-semibold text-primary">كل المقالات</Link>
      </div>
      <ul className="card divide-y divide-outline-variant overflow-hidden">
        {posts.map((p) => (
          <li key={p.id}>
            <Link href={`/blog/${p.slug}`} className="flex items-center gap-3 px-4 py-3.5 hover:bg-surface-low">
              <span className="chip-icon chip-icon-green"><Icon name="menu_book" size={22} /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold leading-snug">{p.title}</span>
                {p.summary && <span className="block truncate text-sm text-on-surface-variant">{p.summary}</span>}
              </span>
              <Icon name="chevron_left" className="text-on-surface-variant" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
