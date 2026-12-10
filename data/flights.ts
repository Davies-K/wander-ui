export type Airport = { code: string; city: string; name: string; cc: string; lat: number; lng: number; abroad?: boolean };

export const airports: Airport[] = [
  { code: "BER", city: "Berlin", name: "Brandenburg", cc: "de", lat: 52.3667, lng: 13.5033 },
  { code: "LIS", city: "Lisbon", name: "Humberto Delgado", cc: "pt", lat: 38.7742, lng: -9.1342 },
  { code: "BCN", city: "Barcelona", name: "El Prat", cc: "es", lat: 41.2974, lng: 2.0833 },
  { code: "MAD", city: "Madrid", name: "Barajas", cc: "es", lat: 40.4983, lng: -3.5676 },
  { code: "CDG", city: "Paris", name: "Charles de Gaulle", cc: "fr", lat: 49.0097, lng: 2.5479 },
  { code: "LHR", city: "London", name: "Heathrow", cc: "gb", lat: 51.47, lng: -0.4543 },
  { code: "AMS", city: "Amsterdam", name: "Schiphol", cc: "nl", lat: 52.3105, lng: 4.7683 },
  { code: "BUD", city: "Budapest", name: "Liszt Ferenc", cc: "hu", lat: 47.4369, lng: 19.2556 },
  { code: "PRG", city: "Prague", name: "Václav Havel", cc: "cz", lat: 50.1008, lng: 14.26 },
  { code: "FCO", city: "Rome", name: "Fiumicino", cc: "it", lat: 41.8003, lng: 12.2389 },
  { code: "CPH", city: "Copenhagen", name: "Kastrup", cc: "dk", lat: 55.618, lng: 12.656 },
  { code: "ACC", city: "Accra", name: "Kotoka", cc: "gh", lat: 5.6052, lng: -0.1668, abroad: true },
  { code: "RAK", city: "Marrakesh", name: "Menara", cc: "ma", lat: 31.6069, lng: -8.0363, abroad: true },
  { code: "DXB", city: "Dubai", name: "Dubai International", cc: "ae", lat: 25.2532, lng: 55.3657, abroad: true },
  { code: "JFK", city: "New York", name: "John F. Kennedy", cc: "us", lat: 40.6413, lng: -73.7781, abroad: true },
];

export const flag = (cc: string) => `https://flagcdn.com/w80/${cc}.png`;

const airlines = [
  { name: "Ryanair", color: "#073590" },
  { name: "easyJet", color: "#ff6600" },
  { name: "Eurowings", color: "#a5004f" },
  { name: "Lufthansa", color: "#05164d" },
  { name: "TAP Air Portugal", color: "#16a34a" },
  { name: "Vueling", color: "#e8b100" },
  { name: "KLM", color: "#00a1de" },
  { name: "Wizz Air", color: "#c6007e" },
];

export function km(a: Airport, b: Airport) {
  const R = 6371, r = Math.PI / 180;
  const dLat = (b.lat - a.lat) * r, dLng = (b.lng - a.lng) * r;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * r) * Math.cos(b.lat * r) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
};

export function cheapest(from: Airport, to: Airport, dayIndex: number) {
  const base = 19 + km(from, to) * 0.055;
  return Math.round(base * (0.75 + hash(`${from.code}${to.code}${dayIndex}`) * 0.7));
}

export type Flight = { id: string; airline: string; color: string; dep: string; arr: string; dur: string; stops: number; price: number };

export function flightsFor(from: Airport, to: Airport, dayIndex: number): Flight[] {
  const dist = km(from, to);
  const mins = Math.round(dist / 12.5 + 35);
  const n = 5;
  const low = cheapest(from, to, dayIndex);
  return Array.from({ length: n }, (_, i) => {
    const r = hash(`${from.code}${to.code}${dayIndex}${i}`);
    const a = airlines[Math.floor(r * airlines.length)];
    const depMin = 6 * 60 + 25 + i * 170 + Math.round(r * 50);
    const stops = dist > 3500 && i % 2 === 1 ? 1 : 0;
    const total = mins + stops * 95;
    const fmt = (m: number) => `${String(Math.floor((m / 60) % 24)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    return {
      id: `${from.code}-${to.code}-${dayIndex}-${i}`,
      airline: a.name,
      color: a.color,
      dep: fmt(depMin),
      arr: fmt(depMin + total),
      dur: `${Math.floor(total / 60)}h ${String(total % 60).padStart(2, "0")}m`,
      stops,
      price: i === 0 ? low : Math.round(low * (1 + r * 0.9)),
    };
  }).sort((x, y) => x.price - y.price);
}
