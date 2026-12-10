const DAY = 86400000;

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
export const addDays = (d: Date, n: number) => new Date(startOfDay(d).getTime() + n * DAY);

export const fmtShort = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric" }); // "Fri 11"
export const fmtLong = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" }); // "Friday 11 December"
export const fmtMed = (d: Date) => d.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" }); // "Fri 11 Dec"

export const fmtTime = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  const hr = h % 12 === 0 ? 12 : h % 12;
  const ap = h < 12 ? "am" : "pm";
  if (h === 23 && m === 59) return "midnight";
  return m ? `${hr}:${String(m).padStart(2, "0")}${ap}` : `${hr}${ap}`;
};

/** Offsets (from today) of this coming Friday..Sunday. If today is already the weekend, from today to Sunday. */
export function weekendRange(today: Date): [number, number] {
  const dow = today.getDay(); // 0 Sun .. 6 Sat
  if (dow === 0) return [0, 0];
  if (dow === 6) return [0, 1];
  if (dow === 5) return [0, 2];
  const toFri = 5 - dow;
  return [toFri, toFri + 2];
}
