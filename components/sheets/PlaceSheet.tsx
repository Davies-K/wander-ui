"use client";

import { useState } from "react";
import { Place, places } from "@/data/places";
import { openParam, useStore } from "@/lib/store";
import { useWeather, WeatherIcon, kindOf, label as wLabel } from "@/lib/weather";
import { Btn, Img, Verified } from "../ui";
import { InfoRow, SheetActions } from "./parts";
import * as I from "../icons";

const primary: Record<Place["kind"], string> = {
  nightlife: "Get on the guestlist",
  food: "Reserve a table",
  free: "Add to my plan",
  hotspot: "Add to my plan",
};

export default function PlaceSheet({ p }: { p: Place }) {
  const { saved, toggleSaved, say, setHoverId } = useStore();
  const [more, setMore] = useState(false);
  const w = useWeather(p.lat, p.lng);
  const nearby = places.filter((x) => x.city === p.city && x.id !== p.id).slice(0, 5);
  const isSaved = saved.has(p.id);

  return (
    <div className="thin-scroll h-full overflow-y-auto p-4 pb-10">
      <div className="relative">
        <Img src={p.img} w={800} h={540} eager className="aspect-[3/2] w-full rounded-2xl" />
        {p.verified && (
          <span className="absolute bottom-3 left-3">
            <Verified />
          </span>
        )}
        <SheetActions title={p.name} />
      </div>

      <div className="animate-rise mt-4" style={{ animationDelay: "60ms" }}>
        <h1 className="font-serif text-[26px] leading-[1.1] font-medium">{p.name}</h1>
        <p className="mt-1.5 text-[13px] text-soft">
          {p.category} in {p.area}, {p.city}
        </p>

        <div className="mt-4 flex gap-2">
          <Btn className="flex-1" onClick={() => toggleSaved(p.id)}>
            <I.Heart size={15} filled={isSaved} /> {isSaved ? "Saved" : "Save"}
          </Btn>
          <Btn variant="primary" className="flex-[1.6]" onClick={() => say(`${primary[p.kind]}: demo only`)}>
            {primary[p.kind]}
          </Btn>
        </div>

        {p.perk && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-good-bg px-3.5 py-3 ring-1 ring-good-line">
            <span className="font-serif text-2xl leading-none text-good">{p.perk.badge}</span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{p.perk.title}</span>
              <span className="block text-xs text-good-soft">
                {p.perk.ends}
                {p.perk.was ? ` · usually ${p.perk.was}` : ""}
              </span>
            </span>
          </div>
        )}

        <div className="mt-4 overflow-hidden rounded-2xl ring-1 ring-line">
          <InfoRow icon={<I.Tag size={16} />} title={p.price} sub="Price" />
          <InfoRow icon={<I.Clock size={16} />} title={p.hours} sub="Hours" />
          <InfoRow icon={<I.Pin size={16} />} title={`${p.area}, ${p.city}`} sub={p.country} last={!w} />
          {w && (
            <InfoRow
              icon={<WeatherIcon code={w.code} isDay={w.isDay} />}
              title={`${w.temp}° · ${wLabel[kindOf(w.code)]}`}
              sub={`Right now in ${p.city}`}
              last
            />
          )}
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {p.tags.map((t) => (
            <span key={t} className="rounded-full px-2.5 py-1 text-xs text-soft ring-1 ring-line">
              {t}
            </span>
          ))}
        </div>

        <h2 className="mt-6 mb-2 font-serif text-xl font-medium">About</h2>
        <p className={`text-[13px] leading-relaxed text-soft ${more ? "" : "line-clamp-3"}`}>{p.blurb}</p>
        {p.blurb.length > 140 && (
          <button onClick={() => setMore((m) => !m)} className="mt-2 text-xs font-medium">
            {more ? "Show less" : "Read more"}
          </button>
        )}

        {nearby.length > 0 && (
          <>
            <h2 className="mt-7 mb-1 font-serif text-xl font-medium">More in {p.city}</h2>
            <div>
              {nearby.map((x) => (
                <button
                  key={x.id}
                  onClick={() => openParam("place", x.id)}
                  onMouseEnter={() => setHoverId(x.id)}
                  onMouseLeave={() => setHoverId(null)}
                  className="group flex w-full items-center gap-3 border-b border-line py-2.5 text-left last:border-0"
                >
                  <Img src={x.img} w={120} h={120} className="size-12 shrink-0 rounded-xl" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-semibold group-hover:underline group-hover:underline-offset-2">{x.name}</span>
                    <span className="block truncate text-xs text-soft">
                      {x.category} · {x.price}
                    </span>
                  </span>
                  <span className="text-muted">
                    <I.ChevronRight />
                  </span>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
