import Link from "next/link";
import { Icon } from "@/components/Icons";
import { readMinutes, type Post } from "@/lib/posts";

export const postDate = (iso?: string | null) => (iso ? new Date(iso).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "long", year: "numeric" }) : "");

export function PostCard({ p }: { p: Post }) {
  return (
    <Link href={`/blog/${p.slug}`} className="card block space-y-2 p-4 transition-colors hover:bg-surface-low">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="pill">ملخص بحث</span>
        {p.tags.slice(0, 3).map((t) => <span key={t} className="pill bg-surface-mid text-on-surface-variant">{t}</span>)}
      </div>
      <h2 className="text-lg font-bold leading-snug">{p.title}</h2>
      {p.summary && <p className="line-clamp-3 text-on-surface-variant">{p.summary}</p>}
      <p className="num flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-on-surface-variant">
        <span>{postDate(p.published_at)}</span>
        <span>{readMinutes(p)} دقيقة قراية</span>
        {p.source_journal && <span className="flex items-center gap-1"><Icon name="menu_book" size={14} />{p.source_journal}{p.source_year ? ` ${p.source_year}` : ""}</span>}
      </p>
    </Link>
  );
}
