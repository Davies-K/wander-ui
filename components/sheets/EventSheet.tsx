"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Ev, priceLabel } from "@/data/events";
import { addDays, fmtLong, fmtTime } from "@/lib/dates";
import { useStore, useToday } from "@/lib/store";
import { useWeather, WeatherIcon, kindOf, label as wLabel } from "@/lib/weather";
import { Btn, Img, Stepper, tone } from "../ui";
import { InfoRow, Initials, SheetActions } from "./parts";
import * as I from "../icons";

export default function EventSheet({ e }: { e: Ev }) {
  const today = useToday();
  const router = useRouter();
  const { say } = useStore();
  const [ticket, setTicket] = useState(0);
  const [qty, setQty] = useState(1);
  const [more, setMore] = useState(false);
  const [booked, setBooked] = useState(false);
  const w = useWeather(e.lat, e.lng);

  const date = today ? addDays(today, e.day) : null;
  const endsNextDay = e.end < e.start;
  const endDate = date && endsNextDay ? addDays(date, 1) : null;
  const iso = date ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}` : "";
  const fc = w?.daily.find((d) => d.date === iso);
  const t = e.tickets[ticket];
  const total = t.price * qty;

  return (
    <div className="thin-scroll h-full overflow-y-auto p-4 pb-10">
      <div className="relative">
        <Img src={e.img} w={760} h={950} eager className="aspect-[4/5] w-full rounded-2xl" />
        <SheetActions title={e.title} />
      </div>

      <div className="animate-rise mt-4" style={{ animationDelay: "60ms" }}>
        <span className={`inline-flex h-5 items-center rounded-md px-2 text-[11px] font-medium ${tone(e.tag)}`}>{e.tag}</span>
        <h1 className="mt-2 font-serif text-[26px] leading-[1.1] font-medium">{e.title}</h1>
        <p className="mt-2 flex items-center gap-2 text-xs text-muted">
          <Initials name={e.host} /> Hosted by <span className="text-soft">{e.host}</span>
        </p>

        <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-line">
          <InfoRow
            icon={<I.Calendar />}
            title={date ? fmtLong(date) : <span className="shimmer inline-block h-3 w-32 rounded" />}
            sub={
              e.days && e.days > 1
                ? `${fmtTime(e.start)} to ${fmtTime(e.end)}, daily for ${e.days} days`
                : `${fmtTime(e.start)} to ${endDate ? endDate.toLocaleDateString("en-GB", { weekday: "short" }) + " " : ""}${fmtTime(e.end)}`
            }
          />
          <InfoRow icon={<I.Pin />} title={e.venue} sub={`${e.area}, ${e.city}`} last={!fc} />
          {fc && (
            <InfoRow
              icon={<WeatherIcon code={fc.code} />}
              title={`${fc.max}° / ${fc.min}° · ${wLabel[kindOf(fc.code)]}`}
              sub="Forecast for the day"
              last
            />
          )}
        </div>

        <h2 className="mt-6 mb-3 font-serif text-xl font-medium">Tickets</h2>
        <div role="radiogroup" aria-label="Ticket type" className="grid gap-2">
          {e.tickets.map((tk, i) => (
            <button
              key={tk.name}
              role="radio"
              aria-checked={ticket === i}
              onClick={() => setTicket(i)}
              className={`flex h-11 items-center gap-3 rounded-full px-4 text-sm transition-[box-shadow,background] duration-150 ${
                ticket === i ? "bg-card ring-1 ring-ink/70" : "ring-1 ring-line hover:bg-card/60"
              }`}
            >
              <span className={`grid size-4 place-items-center rounded-full ring-1 transition-colors ${ticket === i ? "ring-ink" : "ring-line-strong"}`}>
                <span className={`size-2 rounded-full bg-ink transition-transform duration-200 ${ticket === i ? "scale-100" : "scale-0"}`} />
              </span>
              <span className="flex-1 text-left font-medium">{tk.name}</span>
              <span className="text-soft tabular-nums">{tk.price === 0 ? "Free" : `€${tk.price}`}</span>
            </button>
          ))}
        </div>

        <p className="mt-4 mb-2 text-xs text-muted">How many</p>
        <div className="flex items-center gap-2">
          <Stepper value={qty} onChange={setQty} />
          <Btn onClick={() => router.push(`/?q=${encodeURIComponent(`Tell me about ${e.title}`)}`)}>Ask Wander</Btn>
          <Btn
            variant="primary"
            className="flex-1"
            onClick={() => {
              setBooked(true);
              say(total === 0 ? "You're on the list" : `${qty} × ${t.name} held for 10 minutes`);
            }}
          >
            {booked ? "Added ✓" : total === 0 ? "Get tickets" : `Get tickets · €${total}`}
          </Btn>
        </div>
        {booked && (
          <p className="animate-rise mt-3 rounded-xl bg-good-bg px-3 py-2 text-xs text-good ring-1 ring-good-line">
            Demo only: no payment is taken. {priceLabel(e)} · {qty} {qty === 1 ? "ticket" : "tickets"}.
          </p>
        )}

        <h2 className="mt-7 mb-2 font-serif text-xl font-medium">About</h2>
        <p className={`text-[13px] leading-relaxed text-soft ${more ? "" : "line-clamp-3"}`}>{e.about}</p>
        <button onClick={() => setMore((m) => !m)} className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-ink">
          {more ? "Show less" : "Read more"}{" "}
          <span className={`transition-transform ${more ? "rotate-180" : ""}`}>
            <I.ChevronDown size={14} />
          </span>
        </button>
      </div>
    </div>
  );
}
