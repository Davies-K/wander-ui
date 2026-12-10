export type DealCat = "Nightlife" | "Food & drink" | "Tours" | "Museums" | "Wellness" | "Stays" | "Shopping" | "Activities";

export type Deal = {
  id: string;
  title: string;
  venue: string;
  cat: DealCat;
  city: string;
  area: string;
  price: number;
  was: number;
  endsIn: number; // days
  verified?: boolean;
  img: string;
  tint: string; // placeholder colour while the photo loads
  about: string;
};

const u = (id: string) => `https://images.unsplash.com/${id}`;

export const deals: Deal[] = [
  { id: "cocktails-becketts", title: "2-for-1 cocktails, 18–21h", venue: "Becketts Kopf", cat: "Food & drink", city: "Berlin", area: "Prenzlauer Berg", price: 12, was: 24, endsIn: 23, verified: true, img: u("photo-1566417713940-fe7c737a9ef2"), tint: "#3b2a2a", about: "Two signature cocktails for the price of one during happy hour, Tuesday to Thursday." },
  { id: "wall-bike-tour", title: "Berlin Wall bike tour", venue: "Fat Tire Tours", cat: "Tours", city: "Berlin", area: "Mitte", price: 24, was: 34, endsIn: 40, verified: true, img: u("photo-1534146789009-76ed5060ec70"), tint: "#c9dccb", about: "4-hour guided ride along the old border strip, bike and helmet included." },
  { id: "bottomless-brunch", title: "Bottomless brunch for two", venue: "House of Small Wonder", cat: "Food & drink", city: "Berlin", area: "Mitte", price: 49, was: 78, endsIn: 12, img: u("photo-1504754524776-8f4f37790ca0"), tint: "#efe1cc", about: "Japanese-American brunch with unlimited coffee and mimosas for 90 minutes." },
  { id: "escape-room-4", title: "Escape room for up to 4", venue: "Exit Lab Berlin", cat: "Activities", city: "Berlin", area: "Friedrichshain", price: 79, was: 119, endsIn: 30, img: u("photo-1569002925653-ed18f55d7292"), tint: "#2a2d3b", about: "60 minutes to break out of a Cold War spy bunker. Weekday slots." },
  { id: "spa-day-pass", title: "Spa day pass with sauna", venue: "Vabali Spa", cat: "Wellness", city: "Berlin", area: "Moabit", price: 29, was: 42, endsIn: 5, verified: true, img: u("photo-1660735698223-23a4edefa264"), tint: "#d8e4dc", about: "Full-day access to 20 saunas, pools and the Balinese garden. Monday to Thursday." },
  { id: "hostel-3-nights", title: "3 nights with breakfast", venue: "Generator Berlin Mitte", cat: "Stays", city: "Berlin", area: "Mitte", price: 69, was: 99, endsIn: 45, img: u("photo-1584132967334-10e028bd69f7"), tint: "#dcd6ef", about: "A bed in a 4-bed dorm for three nights, breakfast included every morning." },
  { id: "pizza-beer", title: "Pizza + craft beer", venue: "Standard Serious Pizza", cat: "Food & drink", city: "Berlin", area: "Prenzlauer Berg", price: 14, was: 19, endsIn: 9, img: u("photo-1513104890138-7c749659a591"), tint: "#f1d7c4", about: "Any Neapolitan pizza with a pint of local craft beer, Sunday to Wednesday." },
  { id: "bouldering-intro", title: "Bouldering intro class", venue: "Boulderklub Kreuzberg", cat: "Activities", city: "Berlin", area: "Kreuzberg", price: 18, was: 30, endsIn: 21, verified: true, img: u("photo-1564769662533-4f00a87b4056"), tint: "#e8e0cf", about: "90-minute beginner session with a coach, shoes and chalk included." },
  { id: "spree-cruise", title: "1-hour Spree river cruise", venue: "Stern und Kreis", cat: "Tours", city: "Berlin", area: "Mitte", price: 15, was: 22, endsIn: 60, img: u("photo-1634627219651-70f2c49a5bcd"), tint: "#cfe0ee", about: "Past Museum Island, the Reichstag and the government quarter, with commentary in English." },
  { id: "kayak-canal", title: "Kayak tour on the canal", venue: "Kanu Berlin", cat: "Tours", city: "Berlin", area: "Kreuzberg", price: 25, was: 39, endsIn: 3, img: u("photo-1480480565647-1c4385c7c0bf"), tint: "#d1e6e4", about: "2-hour guided paddle along the Landwehrkanal. Dry bags and jackets provided." },
  { id: "vintage-20", title: "20% off everything", venue: "Humana Second Hand", cat: "Shopping", city: "Berlin", area: "Friedrichshain", price: 0, was: 0, endsIn: 1, img: u("photo-1521335629791-ce4aec67dd15"), tint: "#ead6d6", about: "Five floors of vintage at Frankfurter Tor. Show the code at the till." },
  { id: "coffee-pastry", title: "Free pastry with any coffee", venue: "The Barn", cat: "Food & drink", city: "Berlin", area: "Mitte", price: 4.5, was: 7.5, endsIn: 14, verified: true, img: u("photo-1760175445000-0e01e193d1cd"), tint: "#e9dccb", about: "Speciality roaster; pick any pastry from the counter with a filter or flat white." },
  { id: "museum-pass", title: "Museum Pass, 3 days", venue: "Museum Island", cat: "Museums", city: "Berlin", area: "Mitte", price: 24, was: 32, endsIn: 31, verified: true, img: u("photo-1716831310903-b8cc71644e3f"), tint: "#e2dccf", about: "Unlimited entry to 30 state museums for three consecutive days." },
  { id: "tresor-early", title: "Early-bird club entry", venue: "Tresor", cat: "Nightlife", city: "Berlin", area: "Mitte", price: 12, was: 18, endsIn: 4, img: u("photo-1501386761578-eac5c94b800a"), tint: "#2b2140", about: "Entry before 01:00 on Friday or Saturday. Door policy still applies." },
  { id: "sisyphos-guestlist", title: "Weekend guestlist", venue: "Sisyphos", cat: "Nightlife", city: "Berlin", area: "Rummelsburg", price: 12, was: 17, endsIn: 4, img: u("photo-1665582968862-f0bb54e3fa5f"), tint: "#3a2b24", about: "Guestlist spot for this weekend's marathon session." },
  { id: "teufelsberg-sunset", title: "Sunset ticket", venue: "Teufelsberg", cat: "Tours", city: "Berlin", area: "Grunewald", price: 6, was: 9, endsIn: 18, img: u("photo-1653812481312-acf157576a26"), tint: "#d9d3c5", about: "Entry after 15:00 to the old listening station and its street-art galleries." },
  { id: "timeout-nata", title: "Free pastel de nata with any main", venue: "Time Out Market", cat: "Food & drink", city: "Lisbon", area: "Cais do Sodré", price: 12, was: 14, endsIn: 10, img: u("photo-1571786501319-8bb7ba838799"), tint: "#f0dfc7", about: "Order any main dish and get a warm pastel de nata on the house." },
  { id: "boqueria-tapas", title: "Tapas tour of La Boqueria", venue: "La Boqueria", cat: "Tours", city: "Barcelona", area: "La Rambla", price: 39, was: 55, endsIn: 25, verified: true, img: u("photo-1752605158021-6ca2665f6acc"), tint: "#f1d5cc", about: "Two hours, six tastings and a glass of cava with a local guide." },
];

export const dealCats: ("All" | DealCat)[] = ["All", "Nightlife", "Food & drink", "Tours", "Museums", "Wellness", "Activities", "Stays", "Shopping"];

export const discount = (d: Deal) => (d.was > 0 ? Math.round((1 - d.price / d.was) * 100) : 20);
export const fmtEur = (n: number) => (Number.isInteger(n) ? `€${n}` : `€${n.toFixed(2)}`);
