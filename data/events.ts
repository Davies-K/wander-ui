// Demo events. `day` is days from today (0 = today), so the demo always looks current.

export type EventCat =
  | "Parties"
  | "Concerts & live music"
  | "Arts & culture"
  | "Meetups & talks"
  | "Markets & pop-ups"
  | "Comedy"
  | "Food & drink"
  | "Festivals"
  | "Sports & wellness"
  | "Classes & dance";

export type Ticket = { name: string; price: number };

export type Ev = {
  id: string;
  title: string;
  cat: EventCat;
  day: number;
  days?: number; // runs for N days
  start: string; // "23:00"
  end: string;
  venue: string;
  area: string;
  city: string;
  lat: number;
  lng: number;
  img: string;
  host: string;
  tickets: Ticket[];
  about: string;
  tag: string; // short pill text
};

const u = (id: string) => `https://images.unsplash.com/${id}`;

export const events: Ev[] = [
  {
    id: "karaoke-monster-ronsons", title: "Karaoke Night at Monster Ronson's", cat: "Parties", day: 0, start: "20:00", end: "03:00",
    venue: "Monster Ronson's Ichiban Karaoke", area: "Friedrichshain", city: "Berlin", lat: 52.5082, lng: 13.451, img: u("photo-1507676184212-d03ab07a01bf"),
    host: "Monster Ronson's", tickets: [{ name: "Entry", price: 0 }], tag: "Party",
    about: "Berlin's loudest karaoke bar. Grab the main stage or book one of the private booths with friends. Drag karaoke on the big stage from 22:00.",
  },
  {
    id: "jazz-a-trane", title: "Late Jazz Session", cat: "Concerts & live music", day: 1, start: "21:00", end: "00:30",
    venue: "A-Trane", area: "Charlottenburg", city: "Berlin", lat: 52.5065, lng: 13.3214, img: u("photo-1415201364774-f6f0bb35f28f"),
    host: "A-Trane Jazz Club", tickets: [{ name: "Standard", price: 18 }, { name: "Student", price: 12 }], tag: "Concert",
    about: "An intimate jazz club where the house trio opens the night and the jam session runs after midnight. Musicians bring your instrument, entry is free after 00:30.",
  },
  {
    id: "tech-meetup-factory", title: "Berlin Tech Meetup: AI in Product", cat: "Meetups & talks", day: 1, start: "18:30", end: "21:30",
    venue: "Factory Berlin Görlitzer Park", area: "Kreuzberg", city: "Berlin", lat: 52.4979, lng: 13.4369, img: u("photo-1504384764586-bb4cdc1707b0"),
    host: "Berlin Product People", tickets: [{ name: "Standard", price: 0 }], tag: "Meetup",
    about: "Three short talks from product teams shipping AI features, then pizza and drinks. Talks are in English.",
  },
  {
    id: "comedy-cafe-open-mic", title: "English Comedy Open Mic", cat: "Comedy", day: 2, start: "20:00", end: "22:30",
    venue: "Comedy Café Berlin", area: "Neukölln", city: "Berlin", lat: 52.485, lng: 13.439, img: u("photo-1527224857830-43a7acc85260"),
    host: "Comedy Café Berlin", tickets: [{ name: "Pay what you want", price: 0 }], tag: "Comedy",
    about: "Twelve comics, five minutes each, all in English. A mix of first-timers and regulars from the Berlin scene. Hat goes round at the end.",
  },
  {
    id: "street-food-thursday", title: "Street Food Thursday", cat: "Food & drink", day: 2, start: "17:00", end: "22:00",
    venue: "Markthalle Neun", area: "Kreuzberg", city: "Berlin", lat: 52.5022, lng: 13.4318, img: u("photo-1555939594-58d7cb561ad1"),
    host: "Markthalle Neun", tickets: [{ name: "Entry", price: 0 }], tag: "Food",
    about: "Dozens of stalls from Taiwanese bao to Peruvian ceviche under the old market-hall roof. Come hungry and come early.",
  },
  {
    id: "photo-opening-co", title: "Opening: Photography from the East", cat: "Arts & culture", day: 2, start: "19:00", end: "22:00",
    venue: "C/O Berlin", area: "Charlottenburg", city: "Berlin", lat: 52.507, lng: 13.332, img: u("photo-1764470739118-bfbfddb74d9e"),
    host: "C/O Berlin", tickets: [{ name: "Opening night", price: 0 }], tag: "Exhibition",
    about: "Opening night of a new show on Eastern European photography since 1989. Free entry on the opening night only, with drinks and a DJ.",
  },
  {
    id: "techno-about-blank", title: "Kreuzberg Techno Sessions", cat: "Parties", day: 3, start: "23:59", end: "10:00",
    venue: "://about blank", area: "Friedrichshain", city: "Berlin", lat: 52.5036, lng: 13.4663, img: u("photo-1533174072545-7a4b6ad7a6c3"),
    host: "Sessions Collective", tickets: [{ name: "Early bird", price: 12 }, { name: "Standard", price: 18 }, { name: "At the door", price: 22 }], tag: "Party",
    about: "Two floors and a garden, from deep house to hard techno until mid-morning. No photos on the dancefloor.",
  },
  {
    id: "vinyl-night-prince-charles", title: "Vinyl Night: Soul & Funk", cat: "Parties", day: 3, start: "21:00", end: "04:00",
    venue: "Prince Charles", area: "Kreuzberg", city: "Berlin", lat: 52.5003, lng: 13.414, img: u("photo-1616714109948-c74fe5029a4d"),
    host: "Crate Diggers Berlin", tickets: [{ name: "Before 23:00", price: 0 }, { name: "After 23:00", price: 8 }], tag: "Party",
    about: "All-vinyl soul, funk and disco in a former swimming pool. Free before 23:00.",
  },
  {
    id: "gallery-night-kindl", title: "Gallery Night: New Painters", cat: "Arts & culture", day: 3, start: "18:00", end: "23:00",
    venue: "KINDL – Centre for Contemporary Art", area: "Neukölln", city: "Berlin", lat: 52.4697, lng: 13.4268, img: u("photo-1569783721854-33a99b4c0bae"),
    host: "KINDL", tickets: [{ name: "Entry", price: 0 }], tag: "Exhibition",
    about: "Late opening across all floors of the old brewery, with artist talks at 19:00 and 21:00.",
  },
  {
    id: "winter-night-market-raw", title: "Winter Night Market", cat: "Markets & pop-ups", day: 3, days: 2, start: "17:00", end: "23:00",
    venue: "RAW-Gelände", area: "Friedrichshain", city: "Berlin", lat: 52.5075, lng: 13.454, img: u("photo-1535898331935-2d274aff0fbc"),
    host: "RAW Kultur", tickets: [{ name: "Entry", price: 0 }], tag: "Market",
    about: "Designers, vintage sellers and street food among the old railway workshops. Fire pits and mulled wine.",
  },
  {
    id: "winter-lights-festival", title: "Winter Lights Festival", cat: "Festivals", day: 3, days: 3, start: "16:30", end: "22:00",
    venue: "Botanical Garden Dahlem", area: "Dahlem", city: "Berlin", lat: 52.455, lng: 13.306, img: u("photo-1565165361963-3dd9fc151db1"),
    host: "Winter Lights Berlin", tickets: [{ name: "Adult", price: 19 }, { name: "Child", price: 9 }], tag: "Festival",
    about: "A two-kilometre walk through the botanical garden lit by large light installations, with music and a small Christmas village.",
  },
  {
    id: "rooftop-party-weekend", title: "Fête de Décembre – Rooftop", cat: "Parties", day: 4, start: "22:00", end: "05:00",
    venue: "Weekend Club, Alexanderplatz", area: "Mitte", city: "Berlin", lat: 52.5215, lng: 13.413, img: u("photo-1485872299829-c673f5194813"),
    host: "Fête Berlin", tickets: [{ name: "Standard", price: 12 }, { name: "VIP table (6)", price: 180 }], tag: "Party",
    about: "House and disco on the 15th floor with the TV tower right outside the window.",
  },
  {
    id: "indie-showcase-lido", title: "Live at Lido: Indie Showcase", cat: "Concerts & live music", day: 4, start: "20:00", end: "23:30",
    venue: "Lido", area: "Kreuzberg", city: "Berlin", lat: 52.4996, lng: 13.446, img: u("photo-1718182146459-663f14e67feb"),
    host: "Lido Berlin", tickets: [{ name: "Standard", price: 22 }], tag: "Concert",
    about: "Four up-and-coming Berlin bands in a former 1950s cinema, followed by the indie club night.",
  },
  {
    id: "ice-skating-potsdamer", title: "Winter World Ice Skating", cat: "Sports & wellness", day: 4, days: 2, start: "12:00", end: "22:00",
    venue: "Potsdamer Platz", area: "Tiergarten", city: "Berlin", lat: 52.5096, lng: 13.376, img: u("photo-1682953393270-1dd49c0c4989"),
    host: "Winterwelt", tickets: [{ name: "Skating + skate hire", price: 8 }, { name: "Skating only", price: 5 }], tag: "Outdoors",
    about: "Outdoor ice rink and a giant toboggan slide between the towers of Potsdamer Platz.",
  },
  {
    id: "boat-party-spree", title: "Spree Boat Party", cat: "Parties", day: 4, start: "20:00", end: "01:00",
    venue: "Treptower Hafen", area: "Treptow", city: "Berlin", lat: 52.4932, lng: 13.471, img: u("photo-1628336707631-68131ca720c3"),
    host: "Spree Rave", tickets: [{ name: "Standard", price: 25 }], tag: "Party",
    about: "Three hours on a heated party boat down the Spree past the Oberbaum Bridge and the East Side Gallery.",
  },
  {
    id: "kater-blau-saturday", title: "Kater Blau Weekender", cat: "Parties", day: 4, start: "23:59", end: "12:00",
    venue: "Kater Blau", area: "Friedrichshain", city: "Berlin", lat: 52.5114, lng: 13.426, img: u("photo-1603190287605-e6ade32fa852"),
    host: "Kater Blau", tickets: [{ name: "Door", price: 15 }], tag: "Party",
    about: "A riverside club in the Holzmarkt village, running straight from Saturday night into Sunday afternoon.",
  },
  {
    id: "mauerpark-flea-karaoke", title: "Flea Market + Bearpit Karaoke", cat: "Markets & pop-ups", day: 5, start: "10:00", end: "18:00",
    venue: "Mauerpark", area: "Prenzlauer Berg", city: "Berlin", lat: 52.5433, lng: 13.4022, img: u("photo-1597668900045-b9283c0de174"),
    host: "Mauerpark Flohmarkt", tickets: [{ name: "Entry", price: 0 }], tag: "Market",
    about: "Hundreds of stalls with vintage, vinyl and street food, then open-air karaoke in the amphitheatre from 15:00.",
  },
  {
    id: "yoga-holzmarkt", title: "Sunday Yoga by the River", cat: "Sports & wellness", day: 5, start: "11:00", end: "12:30",
    venue: "Holzmarkt 25", area: "Friedrichshain", city: "Berlin", lat: 52.5113, lng: 13.4256, img: u("photo-1544367567-0f2fcb009e0b"),
    host: "Flow Berlin", tickets: [{ name: "Drop-in", price: 12 }, { name: "With mat hire", price: 15 }], tag: "Wellness",
    about: "A gentle vinyasa class in a heated wooden hall by the Spree, followed by coffee at the bakery.",
  },
  {
    id: "salsa-claerchens", title: "Salsa Social", cat: "Classes & dance", day: 5, start: "19:00", end: "23:30",
    venue: "Clärchens Ballhaus", area: "Mitte", city: "Berlin", lat: 52.5266, lng: 13.3968, img: u("photo-1504609813442-a8924e83f76e"),
    host: "Salsa Berlin", tickets: [{ name: "Class + social", price: 8 }], tag: "Dance",
    about: "Free-feeling beginner class at 19:00, then the social dance under the mirror-ball until late.",
  },
  {
    id: "christmas-choir-dom", title: "Christmas Choir Concert", cat: "Concerts & live music", day: 5, start: "17:00", end: "18:30",
    venue: "Berliner Dom", area: "Mitte", city: "Berlin", lat: 52.5191, lng: 13.401, img: u("photo-1720186576697-24c1496a07e1"),
    host: "Berliner Domkantorei", tickets: [{ name: "Standard", price: 15 }, { name: "Reduced", price: 10 }], tag: "Concert",
    about: "Advent carols and Bach in the cathedral, with the choir and the great Sauer organ.",
  },
  {
    id: "tempelhof-run-club", title: "Tempelhof Sunday Run Club", cat: "Sports & wellness", day: 5, start: "09:30", end: "11:00",
    venue: "Tempelhofer Feld", area: "Neukölln", city: "Berlin", lat: 52.4732, lng: 13.401, img: u("photo-1571008887538-b36bb32f4571"),
    host: "Feld Runners", tickets: [{ name: "Free", price: 0 }], tag: "Run",
    about: "5 km or 10 km on the old runways, all paces welcome, coffee after at the north entrance.",
  },
  {
    id: "rooftop-cinema-klunker", title: "Winter Rooftop Cinema", cat: "Arts & culture", day: 6, start: "19:00", end: "21:30",
    venue: "Klunkerkranich", area: "Neukölln", city: "Berlin", lat: 52.4815, lng: 13.4314, img: u("photo-1478720568477-152d9b164e26"),
    host: "Klunkerkranich", tickets: [{ name: "Standard", price: 9 }], tag: "Cinema",
    about: "Cult classics under heaters and blankets on the rooftop. Glühwein included with every ticket.",
  },
  {
    id: "poetry-slam-bethanien", title: "Poetry Slam in English", cat: "Arts & culture", day: 7, start: "20:00", end: "22:00",
    venue: "Kunstquartier Bethanien", area: "Kreuzberg", city: "Berlin", lat: 52.502, lng: 13.424, img: u("photo-1506880018603-83d5b814b5a6"),
    host: "Spoken Berlin", tickets: [{ name: "Standard", price: 5 }], tag: "Poetry",
    about: "Ten poets, three rounds, one audience-voted winner.",
  },
  {
    id: "christmas-market-gendarmenmarkt", title: "WeihnachtsZauber Christmas Market", cat: "Markets & pop-ups", day: 0, days: 14, start: "12:00", end: "22:00",
    venue: "Gendarmenmarkt", area: "Mitte", city: "Berlin", lat: 52.5136, lng: 13.3927, img: u("photo-1639333480194-8bda670e4633"),
    host: "WeihnachtsZauber", tickets: [{ name: "Entry", price: 2 }], tag: "Market",
    about: "Craft stalls, mulled wine and stage shows between the two domes. Free entry before 14:00 on weekdays.",
  },
  // a few outside Berlin
  {
    id: "lux-fragil-friday", title: "Lux Frágil Friday", cat: "Parties", day: 3, start: "23:30", end: "07:00",
    venue: "Lux Frágil", area: "Santa Apolónia", city: "Lisbon", lat: 38.7146, lng: -9.1222, img: u("photo-1670600117666-b975500d77a7"),
    host: "Lux Frágil", tickets: [{ name: "Door", price: 15 }], tag: "Party",
    about: "House and techno with sunrise from the river terrace.",
  },
  {
    id: "fabric-saturday", title: "fabric Saturdays", cat: "Parties", day: 4, start: "23:00", end: "08:00",
    venue: "Fabric", area: "Farringdon", city: "London", lat: 51.5196, lng: -0.1025, img: u("photo-1546458861-14ed75708e11"),
    host: "fabric", tickets: [{ name: "Standard", price: 25 }], tag: "Party",
    about: "Three rooms of house, techno and bass in the old meat-market vaults.",
  },
];

export const eventCats: EventCat[] = [
  "Parties",
  "Concerts & live music",
  "Arts & culture",
  "Meetups & talks",
  "Markets & pop-ups",
  "Food & drink",
  "Sports & wellness",
  "Classes & dance",
  "Comedy",
  "Festivals",
];

export const minPrice = (e: Ev) => Math.min(...e.tickets.map((t) => t.price));
export const priceLabel = (e: Ev) => {
  const prices = e.tickets.map((t) => t.price);
  const min = Math.min(...prices);
  if (prices.every((p) => p === 0)) return "Free";
  if (min === 0) return "Free entry";
  return prices.length > 1 ? `From €${min}` : `€${min}`;
};
