"use client";

import { useState } from "react";
import { Deal, discount, fmtEur } from "@/data/deals";
import { closeParams, useStore } from "@/lib/store";
import { Btn, Img, Verified } from "../ui";
import * as I from "../icons";

export default function DealModal({ d }: { d: Deal }) {
  const { say } = useStore();
  const [code, setCode] = useState<string | null>(null);
  const claim = () => {
    const c = `ROVE-${d.id.slice(0, 3).toUpperCase()}${Math.floor(1000 + Math.random() * 9000)}`;
    setCode(c);
    say("Deal claimed. Show the code at the venue");
  };
  return (
    <div className="animate-fade fixed inset-0 z-[55] grid place-items-end bg-black/55 backdrop-blur-sm sm:place-items-center" onClick={closeParams}>
      <div
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label={d.title}
        className="animate-sheet-up sm:animate-pop w-full max-w-[440px] overflow-hidden rounded-t-3xl bg-surface shadow-[0_22px_55px_oklch(0_0_0/0.45)] ring-1 ring-line sm:rounded-3xl"
      >
        <div className="relative">
          <Img src={d.img} w={880} h={520} eager tint={d.tint} className="aspect-[16/10] w-full" />
          <span className="absolute inset-0 bg-gradient-to-b from-transparent from-45% to-black/55" />
          {d.verified && (
            <span className="absolute top-3 left-3">
              <Verified />
            </span>
          )}
          <span className="absolute bottom-3 left-4 font-serif text-[40px] leading-none font-medium text-white">{discount(d)}% off</span>
          <button
            aria-label="Close"
            onClick={closeParams}
            className="absolute top-3 right-3 grid size-9 place-items-center rounded-full bg-[rgba(20,20,20,0.55)] text-white ring-1 ring-white/15 backdrop-blur-md"
          >
            <I.Close size={15} />
          </button>
        </div>
        <div className="p-5">
          <p className="text-[13px] font-medium text-soft">{d.venue}</p>
          <h2 className="mt-1 font-serif text-2xl leading-tight font-medium">{d.title}</h2>
          <p className="mt-1 text-xs text-muted">
            {d.area}, {d.city} · Ends in {d.endsIn} {d.endsIn === 1 ? "day" : "days"}
          </p>
          <p className="mt-3 text-[13px] leading-relaxed text-soft">{d.about}</p>
          {code ? (
            <div className="animate-rise mt-5 rounded-2xl bg-card p-4 text-center ring-1 ring-line">
              <p className="text-xs text-muted">Show this at {d.venue}</p>
              <p className="mt-1 font-mono text-2xl font-semibold tracking-[0.12em]">{code}</p>
              <p className="mt-1 text-[11px] text-muted">Demo code, not valid at the venue</p>
            </div>
          ) : (
            <div className="mt-5 flex items-center justify-between gap-3">
              {d.price > 0 ? (
                <div>
                  <strong className="block text-xl font-semibold">{fmtEur(d.price)}</strong>
                  <s className="text-xs text-muted">{fmtEur(d.was)}</s>
                </div>
              ) : (
                <strong className="text-lg font-semibold">In store</strong>
              )}
              <Btn variant="primary" className="px-8" onClick={claim}>
                Get deal
              </Btn>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
