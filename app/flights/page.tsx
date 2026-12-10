"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Airport, airports, cheapest, flag, flightsFor } from "@/data/flights";
import { addDays, fmtMed } from "@/lib/dates";
import { useMapPins, useStore, useToday } from "@/lib/store";
import { TopBar } from "@/components/Shell";
import { Img, Segmented, Stepper } from "@/components/ui";
import * as I from "@/components/icons";

const byCode = (c: string) => airports.find((a) => a.code === c)!;

export default function Flights() {
  const today = useToday();
  const { setRoute, say } = useStore();
  const [trip, setTrip] = useState<"one" | "return">("one");
  const [from, setFrom] = useState<Airport>(byCode("BER"));
  const [to, setTo] = useState<Airport>(byCode("LIS"));
  const [day, setDay] = useState(1);
  const [back, setBack] = useState(5);
  const [adults, setAdults] = useState(1);
  const [searched, setSearched] = useState(false);
  const [picker, setPicker] = useState<null | "from" | "to">(null);
  const results = useRef<HTMLDivElement>(null);

  useMapPins([]);
  useEffect(() => {
    setRoute({
      from: { lat: from.lat, lng: from.lng, label: from.city, code: from.code, flag: flag(from.cc) },
      to: { lat: to.lat, lng: to.lng, label: to.city, code: to.code, flag: flag(to.cc) },
    });
  }, [from, to, setRoute]);
  useEffect(() => () => setRoute(null), [setRoute]);

  const days = Array.from({ length: 10 }, (_, i) => i + 1);
  const list = useMemo(() => flightsFor(from, to, day), [from, to, day]);
  const popular = airports.filter((a) => a.code !== from.code && !a.abroad);
  const abroad = airports.filter((a) => a.code !== from.code && a.abroad);

  const go = () => {
    setSearched(true);
    requestAnimationFrame(() => results.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <>
      <TopBar />
      <main className="px-5 pt-6 pb-36">
        <div className="flex items-center justify-between">
          <h1 className="font-serif text-[28px] leading-[1.05] font-medium">Flights</h1>
          <Segmented
            items={[
              { id: "one", label: "One way" },
              { id: "return", label: "Return" },
            ]}
            value={trip}
            onChange={setTrip}
            label="Trip"
          />
        </div>

        <div className="mt-4 rounded-3xl bg-surface p-3 ring-1 ring-line">
          <div className="relative grid grid-cols-2 gap-2">
            {(["from", "to"] as const).map((k) => {
              const a = k === "from" ? from : to;
              return (
                <button
                  key={k}
                  onClick={() => setPicker(picker === k ? null : k)}
                  className={`flex items-center gap-3 rounded-2xl bg-bg p-3 text-left ring-1 transition-colors ${picker === k ? "ring-ink/60" : "ring-line hover:ring-line-strong"}`}
                >
                  <Img src={flag(a.cc)} className="size-9 shrink-0 rounded-full ring-1 ring-line" />
                  <span className="min-w-0">
                    <span className="block text-[11px] text-muted">{k === "from" ? "From" : "To"}</span>
                    <span className="block truncate text-sm font-semibold">
                      {a.code} <span className="font-normal text-soft">{a.city}</span>
                    </span>
                  </span>
                </button>
              );
            })}
            <button
              aria-label="Swap from and to"
              onClick={() => {
                setFrom(to);
                setTo(from);
              }}
              className="absolute top-1/2 left-1/2 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-surface text-soft ring-1 ring-line transition-transform hover:rotate-180 hover:text-ink"
            >
              <I.Swap size={14} />
            </button>
          </div>

          {picker && (
            <div className="animate-pop thin-scroll mt-2 max-h-56 overflow-y-auto rounded-2xl bg-bg p-1.5 ring-1 ring-line">
              {airports
                .filter((a) => a.code !== (picker === "from" ? to.code : from.code))
                .map((a) => (
                  <button
                    key={a.code}
                    onClick={() => {
                      if (picker === "from") setFrom(a);
                      else setTo(a);
                      setPicker(null);
                    }}
                    className="flex h-10 w-full items-center gap-3 rounded-xl px-2.5 text-left text-[13px] hover:bg-card"
                  >
                    <Img src={flag(a.cc)} className="size-6 rounded-full" />
                    <span className="flex-1">
                      {a.city} <span className="text-muted">· {a.code} {a.name}</span>
                    </span>
                  </button>
                ))}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-end gap-2">
            <div className="min-w-0 flex-1">
              <p className="mb-1.5 pl-1 text-[11px] text-muted">Depart</p>
              <DayPick today={today} value={day} onChange={setDay} />
            </div>
            {trip === "return" && (
              <div className="animate-fade min-w-0 flex-1">
                <p className="mb-1.5 pl-1 text-[11px] text-muted">Return</p>
                <DayPick today={today} value={back} onChange={setBack} min={day + 1} />
              </div>
            )}
            <div>
              <p className="mb-1.5 pl-1 text-[11px] text-muted">Adults</p>
              <Stepper value={adults} onChange={setAdults} />
            </div>
            <button onClick={go} className="inline-flex h-11 items-center gap-2 rounded-full bg-ink px-5 text-xs font-semibold text-bg transition-transform active:scale-[0.97]">
              <I.Search size={14} /> Search
            </button>
          </div>
        </div>

        <section className="mt-7">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-serif text-[22px] font-medium">Cheapest each day</h2>
            <span className="text-xs text-soft">
              {from.city} to {to.city}, {adults} {adults === 1 ? "adult" : "adults"}
            </span>
          </div>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5">
            {days.map((d) => (
              <button
                key={d}
                onClick={() => {
                  setDay(d);
                  setSearched(true);
                }}
                className={`grid h-14 w-[76px] shrink-0 content-center rounded-2xl text-center ring-1 transition-[background,box-shadow] ${d === day ? "bg-ink text-bg ring-ink" : "bg-surface ring-line hover:ring-line-strong"}`}
              >
                <span className="text-xs font-medium">{today ? fmtMed(addDays(today, d)).replace(/ \w+$/, "") : "…"}</span>
                <span className={`text-[11px] tabular-nums ${d === day ? "text-bg/70" : "text-muted"}`}>€{cheapest(from, to, d) * adults}</span>
              </button>
            ))}
          </div>
        </section>

        {searched && (
          <section ref={results} className="animate-rise mt-7 scroll-mt-20">
            <div className="mb-3 flex items-baseline justify-between">
              <h2 className="font-serif text-[22px] font-medium">
                {from.code} → {to.code}
              </h2>
              <span className="text-xs text-soft">{today ? fmtMed(addDays(today, day)) : ""}</span>
            </div>
            <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
              {list.map((f, i) => (
                <div key={f.id} className={`flex items-center gap-3 px-4 py-3.5 ${i ? "border-t border-line" : ""}`}>
                  <span className="grid size-9 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: f.color }}>
                    {f.airline
                      .split(" ")
                      .map((w) => w[0])
                      .join("")
                      .slice(0, 2)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-semibold tabular-nums">
                      {f.dep} – {f.arr}
                    </span>
                    <span className="block truncate text-xs text-muted">
                      {f.airline} · {f.dur} · {f.stops ? "1 stop" : "Direct"}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-sm font-semibold tabular-nums">€{f.price * adults * (trip === "return" ? 2 : 1)}</span>
                    {i === 0 && <span className="block text-[11px] text-good">Cheapest</span>}
                  </span>
                  <button onClick={() => say("Booking isn't live in this demo")} className="h-8 rounded-full bg-card px-3 text-xs font-semibold hover:bg-hover">
                    Select
                  </button>
                </div>
              ))}
            </div>
            <p className="mt-2 text-[11px] text-muted/70">Demo fares, generated for the preview.</p>
          </section>
        )}

        <DestList title={`Popular from ${from.city}`} list={popular} from={from} day={day} onPick={(a) => setTo(a)} active={to.code} />
        <DestList title={`Further from ${from.city}`} list={abroad} from={from} day={day} onPick={(a) => setTo(a)} active={to.code} />
      </main>
    </>
  );
}

function DayPick({ today, value, onChange, min = 1 }: { today: Date | null; value: number; onChange: (n: number) => void; min?: number }) {
  return (
    <label className="relative block">
      <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-muted">
        <I.Calendar size={15} />
      </span>
      <select
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-11 w-full appearance-none rounded-full bg-bg pr-8 pl-10 text-[13px] font-medium text-ink ring-1 ring-line outline-none"
      >
        {Array.from({ length: 30 }, (_, i) => i + min).map((d) => (
          <option key={d} value={d}>
            {today ? fmtMed(addDays(today, d)) : `+${d}`}
          </option>
        ))}
      </select>
      <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 text-muted">
        <I.ChevronDown size={14} />
      </span>
    </label>
  );
}

function DestList({ title, list, from, day, onPick, active }: { title: string; list: Airport[]; from: Airport; day: number; onPick: (a: Airport) => void; active: string }) {
  return (
    <section className="mt-8">
      <div className="mb-3 flex items-baseline justify-between">
        <h2 className="font-serif text-[22px] font-medium">{title}</h2>
        <span className="text-xs text-soft">Cheapest one way</span>
      </div>
      <div className="overflow-hidden rounded-2xl bg-surface ring-1 ring-line">
        {list.map((a, i) => (
          <button
            key={a.code}
            onClick={() => onPick(a)}
            className={`group flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-card ${i ? "border-t border-line" : ""} ${active === a.code ? "bg-card" : ""}`}
          >
            <Img src={flag(a.cc)} className="size-8 shrink-0 rounded-full ring-1 ring-line" />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold">{a.city}</span>
              <span className="block truncate text-xs text-muted">
                {a.code} · {a.name}
              </span>
            </span>
            <span className="text-sm font-medium text-soft tabular-nums">from €{cheapest(from, a, day)}</span>
            <span className="text-muted transition-transform group-hover:translate-x-0.5">
              <I.ChevronRight />
            </span>
          </button>
        ))}
      </div>
    </section>
  );
}
