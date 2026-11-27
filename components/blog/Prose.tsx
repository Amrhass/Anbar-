import { parseBody, parseInline, type Block } from "@/lib/posts";

function Inline({ text }: { text: string }) {
  return (
    <>
      {parseInline(text).map((x, i) =>
        x.t === "b" ? <strong key={i} className="font-semibold text-on-surface">{x.text}</strong>
        : x.t === "a" ? <a key={i} href={x.href} target="_blank" rel="noopener noreferrer nofollow" className="font-medium text-primary underline">{x.text}</a>
        : <span key={i}>{x.text}</span>)}
    </>
  );
}

/** نص المقال: مفيش HTML خام، كل حاجة بتتحول لعناصر React */
export function Prose({ body }: { body: string }) {
  const blocks: Block[] = parseBody(body);
  return (
    <div className="space-y-4 text-[17px] leading-[1.9] text-on-surface/90">
      {blocks.map((b, i) => {
        if (b.t === "h2") return <h2 key={i} className="pt-2 text-xl font-bold text-on-surface"><Inline text={b.text} /></h2>;
        if (b.t === "h3") return <h3 key={i} className="text-lg font-semibold text-on-surface"><Inline text={b.text} /></h3>;
        if (b.t === "quote") return <blockquote key={i} className="banner banner-info text-base"><span><Inline text={b.text} /></span></blockquote>;
        if (b.t === "ul") return <ul key={i} className="list-disc space-y-1.5 ps-6">{b.items.map((x, j) => <li key={j}><Inline text={x} /></li>)}</ul>;
        if (b.t === "ol") return <ol key={i} className="list-decimal space-y-1.5 ps-6">{b.items.map((x, j) => <li key={j}><Inline text={x} /></li>)}</ol>;
        return <p key={i}><Inline text={(b as { text: string }).text} /></p>;
      })}
    </div>
  );
}
