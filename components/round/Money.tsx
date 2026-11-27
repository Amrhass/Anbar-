"use client";
import { useState } from "react";
import type { MoneyCat, MoneyItem, Round } from "@/lib/broiler";
import { computeStats } from "@/lib/broiler";
import { isLayer } from "@/lib/breeds";
import { MONEY_CATS, catLabel, moneySummary } from "@/lib/round-extra";
import { Icon } from "@/components/Icons";
import { Big, Empty, egp, isoToday, n, shortDate, toNum, uid } from "./ui";

export function Money({ round, onChange }: { round: Round; onChange: (r: Round) => void }) {
  const sum = moneySummary(round);
  const st = computeStats(round);
  const [kind, setKind] = useState<"expense" | "income">("expense");
  const [cat, setCat] = useState<MoneyCat>("chicks");
  const [amount, setAmount] = useState("");
  const [note, setNote] = useState("");
  const [birds, setBirds] = useState("");
  const [kg, setKg] = useState("");
  const [date, setDate] = useState(isoToday());
  const [saleCat, setSaleCat] = useState<"sale" | "eggs">(isLayer(round.breed) ? "eggs" : "sale");
  const [trays, setTrays] = useState("");
  const eggSale = kind === "income" && saleCat === "eggs";
  const pricePerTray = eggSale && toNum(trays) > 0 && toNum(amount) > 0 ? toNum(amount) / toNum(trays) : null;

  const items = [...(round.money ?? [])].sort((a, b) => b.date.localeCompare(a.date));
  const sales = items.filter((m) => m.kind === "income");
  const kgSold = sales.reduce((s, m) => s + (m.kg ?? 0), 0);
  const birdsSold = sales.reduce((s, m) => s + (m.birds ?? 0), 0);
  const costPerKg = kgSold > 0 ? sum.expenses / kgSold : null;

  // حساب سريع للبيع: كيلو × سعر
  const pricePerKg = kind === "income" && toNum(kg) > 0 && toNum(amount) > 0 ? toNum(amount) / toNum(kg) : null;

  const add = () => {
    const a = toNum(amount);
    if (!(a > 0)) return;
    const item: MoneyItem = { id: uid(), date, kind, cat: kind === "income" ? saleCat : cat, amount: a, note: note.trim() || undefined };
    if (kind === "income" && !eggSale) { if (toNum(birds) > 0) item.birds = toNum(birds); if (toNum(kg) > 0) item.kg = toNum(kg); }
    if (eggSale && toNum(trays) > 0) item.trays = toNum(trays);
    onChange({ ...round, money: [...(round.money ?? []), item] });
    setAmount(""); setNote(""); setBirds(""); setKg(""); setTrays("");
  };
  const del = (id: string) => onChange({ ...round, money: (round.money ?? []).filter((m) => m.id !== id) });

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Big label="المصاريف" value={egp(sum.expenses)} />
        <Big label="المبيعات" value={egp(sum.income)} />
        <Big label={sum.net >= 0 ? "المكسب" : "الخسارة لحد دلوقتي"} value={egp(Math.abs(sum.net))} tone={sum.income ? (sum.net >= 0 ? "good" : "bad") : undefined} />
        {costPerKg
          ? <Big label="تكلفة الكيلو الحي" value={egp(costPerKg)} sub={`باعت ${n(kgSold)} كجم من ${n(birdsSold)} طائر`} />
          : <Big label="تكلفة الطائر الحي" value={egp(sum.perBirdAlive)} sub={`على ${n(st.alive)} طائر`} />}
      </div>

      {sum.byCat.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-3 font-semibold">الفلوس راحت فين</h2>
          <ul className="space-y-2">
            {sum.byCat.map((c) => (
              <li key={c.cat}>
                <div className="flex justify-between text-sm"><span>{catLabel(c.cat)}</span><span className="num font-bold">{egp(c.amount)} · {n((c.amount / sum.expenses) * 100)}%</span></div>
                <div className="mt-1 h-2 rounded-full bg-surface-high"><div className="h-2 rounded-full bg-primary" style={{ width: `${(c.amount / sum.expenses) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          {sum.feedFromStock > 0 && <p className="mt-2 text-xs text-on-surface-variant">العلف محسوب منه {egp(sum.feedFromStock)} من شحنات المخزن.</p>}
        </section>
      )}

      <section className="card space-y-3 p-4">
        <h2 className="font-semibold">سجّل مصروف أو بيع</h2>
        <div className="flex gap-2" role="radiogroup">
          <button className="chip" aria-pressed={kind === "expense"} onClick={() => setKind("expense")}>مصروف</button>
          <button className="chip" aria-pressed={kind === "income"} onClick={() => setKind("income")}>بيع</button>
        </div>
        {kind === "income" && (
          <div className="flex flex-wrap gap-2">
            <button className="chip" aria-pressed={saleCat === "eggs"} onClick={() => setSaleCat("eggs")}>بيع بيض</button>
            <button className="chip" aria-pressed={saleCat === "sale"} onClick={() => setSaleCat("sale")}>بيع فراخ</button>
          </div>
        )}
        {kind === "expense" && (
          <div className="flex flex-wrap gap-2">
            {MONEY_CATS.filter((c) => c.kind === "expense").map((c) => (
              <button key={c.id} className="chip" aria-pressed={cat === c.id} onClick={() => setCat(c.id)}>{c.label}</button>
            ))}
          </div>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="label" htmlFor="amt">المبلغ (جنيه)</label>
            <input id="amt" inputMode="decimal" className="field num" value={amount} onChange={(e) => setAmount(e.target.value)} />
          </div>
          <div>
            <label className="label" htmlFor="dt">التاريخ</label>
            <input id="dt" type="date" className="field" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
          {eggSale && (
            <div className="col-span-2">
              <label className="label" htmlFor="tr">عدد الأطباق</label>
              <input id="tr" inputMode="numeric" className="field num" value={trays} onChange={(e) => setTrays(e.target.value)} />
            </div>
          )}
          {kind === "income" && !eggSale && (
            <>
              <div>
                <label className="label" htmlFor="bb">عدد الطيور</label>
                <input id="bb" inputMode="numeric" className="field num" value={birds} onChange={(e) => setBirds(e.target.value)} />
              </div>
              <div>
                <label className="label" htmlFor="kk">الوزن الكلي (كجم)</label>
                <input id="kk" inputMode="decimal" className="field num" value={kg} onChange={(e) => setKg(e.target.value)} />
              </div>
            </>
          )}
          <div className="col-span-2">
            <label className="label" htmlFor="nt">ملاحظة (اختياري)</label>
            <input id="nt" className="field" value={note} onChange={(e) => setNote(e.target.value)} placeholder={kind === "income" ? "اسم التاجر" : "مثلاً: 10 شكاير بادي"} />
          </div>
        </div>
        {pricePerTray && <p className="text-sm text-on-surface-variant">يعني الطبق بـ <b className="num">{egp(pricePerTray)}</b></p>}
        {!eggSale && pricePerKg && <p className="text-sm text-on-surface-variant">يعني الكيلو بـ <b className="num">{egp(pricePerKg)}</b></p>}
        <button className="btn btn-primary w-full" onClick={add} disabled={!(toNum(amount) > 0)}>
          <Icon name="add" /> سجّل
        </button>
      </section>

      {items.length === 0 ? <Empty text="لسه ما سجلتش فلوس. ابدأ بتمن الكتاكيت." /> : (
        <section className="card overflow-hidden">
          <h2 className="p-4 pb-2 font-semibold">كل الحركات</h2>
          <ul>
            {items.map((m) => (
              <li key={m.id} className="flex items-center gap-3 border-t border-outline-variant px-4 py-3">
                <div className="flex-1">
                  <div className="font-bold">{catLabel(m.cat)}{m.note ? <span className="font-normal text-on-surface-variant"> · {m.note}</span> : null}</div>
                  <div className="text-xs text-on-surface-variant">{shortDate(m.date)}{m.trays ? ` · ${n(m.trays)} طبق` : ""}{m.kg ? ` · ${n(m.kg)} كجم` : ""}{m.birds ? ` · ${n(m.birds)} طائر` : ""}</div>
                </div>
                <div className={`num font-semibold ${m.kind === "income" ? "text-primary" : ""}`}>{m.kind === "income" ? "+" : "−"}{egp(m.amount)}</div>
                <button className="btn-text p-2 text-on-surface-variant" aria-label="امسح" onClick={() => del(m.id)}><Icon name="delete" size={20} /></button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
