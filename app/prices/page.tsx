"use client";
import { PRICE_LABELS, daysOld, type CompanyReport, type PriceItem } from "@/lib/prices";
import { fmt, fmtRange, groupDate, usePrices, whenLabel } from "@/components/Prices";
import { Icon } from "@/components/Icons";

const GROUPS: { id: "farm" | "eggs" | "chicks" | "market"; title: string }[] = [
  { id: "farm", title: "الفراخ في المزرعة" },
  { id: "eggs", title: "البيض" },
  { id: "chicks", title: "الكتاكيت" },
  { id: "market", title: "للمستهلك" },
];

function Group({ title, items, date }: { title: string; items: PriceItem[]; date?: string }) {
  if (!items.length) return null;
  return (
    <section className="overflow-hidden rounded-3xl bg-surface-low">
      <h2 className="flex items-baseline justify-between px-4 pt-4 text-sm font-medium text-on-surface-variant">
        <span>{title}</span>
        {date && <span className="text-xs">{whenLabel(date)}</span>}
      </h2>
      <ul className="divide-y divide-outline-variant/60">
        {items.map((it) => (
          <li key={it.key} className="flex items-baseline justify-between gap-4 px-4 py-3.5">
            <span className="font-medium">{PRICE_LABELS[it.key].label}</span>
            <span className="text-end">
              <span className="num text-xl font-semibold">{fmtRange(it.min, it.max)}</span>
              <span className="ms-1 text-sm text-on-surface-variant">{PRICE_LABELS[it.key].unit}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Companies({ data }: { data: CompanyReport }) {
  const rows = [...data.companies].sort((a, b) => (a.starter ?? 1e9) - (b.starter ?? 1e9));
  const cheapest = rows[0]?.starter;
  const cell = (x?: number) => (x == null ? "—" : fmt(x));
  return (
    <section className="overflow-hidden rounded-3xl bg-surface-low">
      <h2 className="flex items-baseline justify-between px-4 pt-4 text-sm font-medium text-on-surface-variant">
        <span>العلف حسب الشركة · جنيه/طن</span>
        <span className="text-xs">{whenLabel(data.date)}</span>
      </h2>
      <table className="num mt-2 w-full text-sm">
        <thead className="text-xs text-on-surface-variant">
          <tr>
            <th scope="col" className="px-4 py-2 text-start font-medium">الشركة</th>
            <th scope="col" className="px-2 py-2 text-end font-medium">بادي</th>
            <th scope="col" className="px-2 py-2 text-end font-medium">نامي</th>
            <th scope="col" className="px-4 py-2 text-end font-medium">ناهي</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-outline-variant/60">
          {rows.map((r) => (
            <tr key={r.company}>
              <th scope="row" className="px-4 py-3 text-start font-medium">
                <span className="inline-flex items-center gap-2.5">
                  <span>{r.company}</span>
                  {r.starter != null && r.starter === cheapest && (
                    <span className="shrink-0 whitespace-nowrap rounded-full bg-primary-container px-1.5 py-0.5 text-[11px] font-medium text-on-primary-container">الأرخص</span>
                  )}
                </span>
              </th>
              <td className="px-2 py-3 text-end font-semibold">{cell(r.starter)}</td>
              <td className="px-2 py-3 text-end">{cell(r.grower)}</td>
              <td className="px-4 py-3 text-end">{cell(r.finisher)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export default function PricesPage() {
  const s = usePrices();
  const poultry = s.status === "ok" ? s.report : null;
  const companies = s.status === "ok" ? s.companies : null;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div>
        <h1 className="text-[28px] font-semibold leading-tight">بورصة الدواجن</h1>
        {s.status === "ok" && <p className="mt-1 text-on-surface-variant">بتتحدّث لوحدها كل كام ساعة</p>}
      </div>

      {s.status === "loading" && (
        <div className="space-y-3" aria-busy="true">
          {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-3xl bg-surface-low" />)}
        </div>
      )}

      {s.status === "error" && (
        <div className="banner banner-warn">
          <Icon name="info" className="shrink-0" />
          <p>الأسعار مش متاحة دلوقتي. جرّب كمان شوية.</p>
        </div>
      )}

      {s.status === "ok" && (
        <>
          {poultry && daysOld(poultry.date) >= 2 && (
            <div className="banner banner-warn">
              <Icon name="warning" className="shrink-0" />
              <p>دي آخر أسعار لقيناها، وهي {whenLabel(poultry.date)}. ممكن تكون اتغيّرت.</p>
            </div>
          )}
          {GROUPS.map((g) => {
            const gItems = poultry ? poultry.items.filter((i) => PRICE_LABELS[i.key].group === g.id) : [];
            return (
              <div key={g.id} className="space-y-5">
                {poultry && <Group title={g.title} date={gItems.length ? groupDate(poultry, gItems) : undefined} items={gItems} />}
                {g.id === "chicks" && companies && <Companies data={companies} />}
              </div>
            );
          })}
          {poultry && (
            <p className="text-sm text-on-surface-variant">
              المصدر: <a href={poultry.source.url} target="_blank" rel="noopener noreferrer" className="underline">{poultry.source.name}</a>
            </p>
          )}
          <p className="text-sm text-on-surface-variant">دي أسعار سوق مُبلَّغ عنها واسترشادية، بتختلف من منطقة للتانية ومن شركة للتانية، ومش ضمان لسعر التعامل الفعلي عندك.</p>
        </>
      )}
    </div>
  );
}
