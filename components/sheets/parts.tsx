"use client";

import { closeParams, useStore } from "@/lib/store";
import * as I from "../icons";

export function SheetActions({ title }: { title: string }) {
  const { say } = useStore();
  const share = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      say("Link copied");
    } catch {
      say(title);
    }
  };
  const glass =
    "grid size-9 place-items-center rounded-full bg-[rgba(20,20,20,0.55)] text-white ring-1 ring-white/15 backdrop-blur-md transition-[background,transform] hover:bg-[rgba(20,20,20,0.8)] active:scale-95";
  return (
    <div className="absolute top-3 right-3 z-10 flex gap-2">
      <button aria-label="Share" onClick={share} className={glass}>
        <I.Share size={15} />
      </button>
      <button aria-label="Close" onClick={closeParams} className={glass}>
        <I.Close size={15} />
      </button>
    </div>
  );
}

export function InfoRow({ icon, title, sub, last }: { icon: React.ReactNode; title: React.ReactNode; sub?: React.ReactNode; last?: boolean }) {
  return (
    <div className={`flex items-center gap-3 px-3.5 py-3 ${last ? "" : "border-b border-line"}`}>
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-card text-soft ring-1 ring-line">{icon}</span>
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium">{title}</span>
        {sub && <span className="block truncate text-xs text-muted">{sub}</span>}
      </span>
    </div>
  );
}

export function Initials({ name }: { name: string }) {
  const ini = name
    .replace(/[^A-Za-z ]/g, "")
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();
  return <span className="grid size-6 place-items-center rounded-full bg-card text-[9px] font-semibold text-soft ring-1 ring-line">{ini || "•"}</span>;
}
