export type TripImage = {
  src: string;
  href: string;
  alt: string;
  caption: string;
};

import { canMap, cityCenter, cityKeyFor, mapQuery, townOfAddress } from "./geocode.ts";

/** Optional booking flag on a place, meal, stay, or ride. Omitted = no chip. */
export type BookingStatus = "booked" | "needed";

/** Short scannable warning or note on a day or entry. */
export type TripCallout = {
  tone: "warning" | "info";
  lead?: string;
  text: string;
};

export type TripSpot = {
  /** Stable id, e.g. "dec18-sight-1". Synthesized at parse time when the JSON omits it. */
  id: string;
  name: string;
  badge: string;
  tone: string;
  hours: string;
  address: string;
  price: string;
  /** Optional reference-image URL (Wikimedia Commons thumb). Empty = placeholder. */
  image: string;
  /** Optional Traditional-Chinese blogger reference post URL. Empty = no link shown. */
  refLink: string;
  /** Short label for refLink (blog/post name). Empty = fallback "參考遊記". */
  refLabel: string;
  html: string;
  /** Planned minutes to spend here (1–720). Omitted = not estimated yet. */
  dwellMin?: number;
  /** Google Maps link the user pasted when adding this place in-app. */
  mapsUrl?: string;
  /** booked | needed. Omitted = no booking chip (backward compatible). */
  bookingStatus?: BookingStatus;
  /** Optional clock or lead, e.g. "08:30" or "早上". */
  at?: string;
  callouts?: TripCallout[];
};

/** A dining entry: café / bar / restaurant / meal. Same display fields as a
 *  sight, plus slot/place/note. Meals live in day.meals, never in day.spots. */
export type TripMeal = {
  /** Stable id, e.g. "dec18-meal-1". Synthesized at parse time when the JSON omits it. */
  id: string;
  slot: string;
  place: string;
  note: string;
  name: string;
  badge: string;
  tone: string;
  hours: string;
  address: string;
  price: string;
  image: string;
  refLink: string;
  refLabel: string;
  html: string;
  /** Planned minutes to spend here (1–720). Omitted = not estimated yet. */
  dwellMin?: number;
  /** Google Maps link the user pasted when adding this place in-app. */
  mapsUrl?: string;
  /** booked | needed. Omitted = no booking chip (backward compatible). */
  bookingStatus?: BookingStatus;
  /** Optional clock or lead, e.g. "08:30" or "早上". */
  at?: string;
  callouts?: TripCallout[];
};

/** A stay entry: one hotel per day (night's hotel, or checkout on the last
 *  day). Same display fields as a sight. Hotels live in day.hotels, never
 *  in day.spots or day.meals. */
export type TripHotel = TripSpot;

/** One entry on a day's unified timeline: a sight, a meal, or a stay. */
export type DayEntry =
  | { kind: "spot"; index: number }
  | { kind: "meal"; index: number }
  | { kind: "hotel"; index: number };

export type TripSun = {
  sunrise: string;
  sunset: string;
  sunriseCity: string;
  sunsetCity: string;
};

export type TripDay = {
  id: string;
  city: string;
  label: string;
  title: string;
  leadHtml: string;
  walkHtml: string;
  foodHtml: string;
  noteHtml: string;
  sun: TripSun;
  meals: TripMeal[];
  hotels: TripHotel[];
  rides: Ride[];
  images: TripImage[];
  spots: TripSpot[];
  /** Unified timeline: entry ids (spot ids + meal ids + hotel ids) in
   *  chronological order.
   *  Empty = old-format day: the app renders the legacy way (spots timeline +
   *  今日美食 box) instead of the unified timeline. */
  timeline: string[];
  /** Optional day start clock (HH:MM, 24h). Used with dwellMin + travelMin
   *  to show planned arrival/leave on 今日規劃. */
  startTime?: string;
  /** Cities visited this date (transfer days). Omitted = [day.city]. */
  cities?: string[];
  callouts?: TripCallout[];
  /** Optional one-line day summary for the overview day card (zh-Hant). */
  summary?: string;
  /** Optional per-day photo advice HTML for the overview day card. */
  photoHtml?: string;
};

/** Optional trip anchor shown on the overview (flight / train / key booking).
 *  dayId links the card to that day; omitted = display only. */
export type TripAnchor = {
  icon?: string;
  label: string;
  detail?: string;
  dayId?: string;
};

/** Optional budget block for the overview. Amounts are display strings so
 *  ranges ("€1,533–2,078") work; share (0–100) sizes the bar segments. */
export type TripBudget = {
  total: string;
  note?: string;
  parts?: { label: string; amount?: string; share?: number }[];
};

export type RationalePoint = { label: string; text: string };

export type TripRationale = {
  city: string;
  title: string;
  summary: string;
  points: RationalePoint[];
  html: string;
};

export type FoodLink = { label: string; href: string };

export type FoodPlace = {
  name: string;
  city: string;
  address: string;
  lines: string[];
  links: FoodLink[];
};

export type Ride = {
  from: string;
  to: string;
  mode: string;
  detail: string;
  price: string;
  note: string;
  /** Legacy destination entry NAME (spot or meal name). "" = transit ride. */
  spot: string;
  /** Destination entry id (a spot id or a meal id). "" = transit ride.
   *  Synthesized from `spot` at parse time when the JSON omits it. */
  entry: string;
  /** Planned minutes for this leg (1–720). Omitted = not estimated yet.
   *  Preferred over parsing `detail`; kept in sync with detail text. */
  travelMin?: number;
  /** Minutes of slack after this leg, e.g. station buffer before a train. */
  bufferMin?: number;
  bookingStatus?: BookingStatus;
  at?: string;
  callouts?: TripCallout[];
};

export type DayMeal = {
  slot: string;
  title: string;
  note: string;
  places: FoodPlace[];
};

export type TripGuide = {
  id: string;
  label: string;
  html: string;
  places: FoodPlace[];
};

export type TripBook = {
  schemaVersion: 1;
  id: string;
  locale: string;
  title: string;
  subtitle: string;
  tagline: string;
  nav: { id: string; label: string }[];
  overviewHtml: string;
  rationales: TripRationale[];
  days: TripDay[];
  transport: {
    introHtml: string;
    blocks: { heading: string; html: string }[];
  };
  guides: TripGuide[];
  footer: string;
  /** Optional first-day date (YYYY-MM-DD). When present it anchors
   *  dayDates / countdown / money-day matching; old JSON without it falls
   *  back to guessing from day labels. */
  startDate?: string;
  /** Optional city display names from the JSON (city code → label, e.g.
   *  { osaka: "大阪" }). Preferred over the built-in CITY_LABEL fallback. */
  cityNames?: Record<string, string>;
  /** Optional overview anchors (flights, trains). Omitted = section hidden. */
  anchors?: TripAnchor[];
  /** Optional overview budget block. Omitted = section hidden. */
  budget?: TripBudget;
};

const CITY_LABEL: Record<string, string> = {
  milan: "米蘭",
  milano: "米蘭",
  florence: "佛羅倫斯",
  firenze: "佛羅倫斯",
  madrid: "馬德里",
  barcelona: "巴塞隆拿",
  lisbon: "里斯本",
  lisboa: "里斯本",
  porto: "波爾圖",
  rome: "羅馬",
  roma: "羅馬",
  paris: "巴黎",
  london: "倫敦",
  seoul: "首爾",
  taipei: "台北",
  bangkok: "曼谷",
  singapore: "新加坡",
  osaka: "大阪",
  kyoto: "京都",
  tokyo: "東京",
  nara: "奈良",
  kobe: "神戶",
  hongkong: "香港",
  hk: "香港",
};

const TRIPS_KEY = "tripbooks.v1";
const NOTES_KEY = "tripnotes.v1";
const UI_KEY = "tripui.v1";
const EDIT_KEY = "tripbook-local-edited";

export type NoteMap = Record<string, Record<string, string>>;

export function cityLabel(city: string, names?: Record<string, string>): string {
  const raw = city.trim();
  if (!raw) return "";
  const key = raw.toLowerCase().replace(/\s+/g, "");
  if (names) {
    const given = names[raw] || names[key];
    if (given) return given;
  }
  if (/[\u4e00-\u9fff]/.test(raw)) return raw;
  if (CITY_LABEL[key]) return CITY_LABEL[key];
  return raw;
}

/** City label using the trip's own JSON names first. */
export function tripCityLabel(trip: Pick<TripBook, "cityNames">, city: string): string {
  return cityLabel(city, trip.cityNames);
}

/** Short free-text note in a day label after the date, e.g. "12/25 聖誕" →
 *  "聖誕", "5/1 Labour Day" → "Labour". Generic — no festival is hard-coded. */
function labelNote(label: string): string {
  const rest = label
    .replace(/（[^）]*）|\([^)]*\)/g, " ")
    .replace(/\d{1,2}\s*月\s*\d{1,2}\s*[日號]?/g, " ")
    .replace(/\d{1,2}\s*[/／.-]\s*\d{1,2}/g, " ")
    .replace(/(?:Day|day|D|第)\s*\d{1,2}\s*[日天]?/g, " ")
    .replace(/[·・|｜,，:：\-–—]/g, " ")
    .trim();
  const word = rest.split(/\s+/).find((bit) => bit && !/^(?:day|d|\d+)$/i.test(bit)) || "";
  if (/[\u4e00-\u9fff]/.test(word)) return word.length <= 4 ? word : "";
  return word.length <= 6 ? word : "";
}

/** Day-of-month for chips: prefer the number AFTER month/day slash (4/2 → 2). */
export function dayChipParts(
  day: { label: string; city: string },
  names?: Record<string, string>,
): { num: string; hint: string } {
  const slash = day.label.match(/(\d{1,2})\s*[/／.\-]\s*(\d{1,2})/);
  const cn = day.label.match(/(\d{1,2})\s*月\s*(\d{1,2})/);
  const num =
    slash?.[2] ??
    cn?.[2] ??
    day.label.match(/(?:Day|day|D|第)\s*(\d{1,2})/)?.[1] ??
    day.label.match(/(\d{1,2})/)?.[1] ??
    day.label.slice(0, 2);
  const note = labelNote(day.label);
  if (note && !/返/.test(note)) return { num, hint: note };
  if (day.label.includes("返")) return { num, hint: "回程" };
  const inside = day.label.match(/（([^）]+)）/)?.[1] ?? "";
  const mark = inside.match(/[一二三四五六日]/)?.[0];
  return { num, hint: mark ? `週${mark}` : inside || cityLabel(day.city, names) };
}

export function cleanCredit(value: string): string {
  const decoded = value
    .replace(/&/g, "&")
    .replace(/"/g, '"')
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/</g, "<")
    .replace(/>/g, ">");
  const plain = decoded.replace(/<[^>]*>/g, " ").replace(/<[^<]*$/g, " ").replace(/\s+/g, " ").trim();
  if (plain.length > 8 && !plain.includes("<")) return plain;
  const license = decoded.match(/（[^（）<>]{2,80}）/);
  return license ? `相片：${license[0]}` : plain.replace(/[<>]/g, "").trim();
}

export function tidyRoot(root: HTMLElement) {
  for (const head of [...root.querySelectorAll("h1, h2, h3, h4")]) {
    const parent = head.parentElement;
    if (!parent) continue;
    const media = [...head.children].filter((el) => el.matches("figure, img")).reverse();
    for (const node of media) parent.insertBefore(node, head.nextSibling);
  }
  for (const credit of [...root.querySelectorAll(".attr")]) {
    credit.textContent = cleanCredit(credit.textContent || "");
  }
}

export function tripStats(trip: TripBook): string {
  const cities = [...new Set(trip.days.map((day) => day.city).filter(Boolean))];
  const spots = trip.days.reduce((sum, day) => sum + day.spots.length, 0);
  const meals = trip.days.reduce((sum, day) => sum + day.meals.length, 0);
  const hotels = trip.days.reduce((sum, day) => sum + day.hotels.length, 0);
  const place = cities.map((city) => cityLabel(city, trip.cityNames)).join(" → ");
  const bits = [`${trip.days.length} 日`, `${spots} 個景點`];
  if (meals) bits.push(`${meals} 餐`);
  if (hotels) bits.push(`${hotels} 住宿`);
  if (place) bits.unshift(place);
  return bits.join(" · ");
}

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

export type TripTiming =
  | { kind: "soon"; days: number }
  | { kind: "now"; index: number; total: number; dayId: string }
  | { kind: "done" };

function startOfDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

function monthDay(text: string): { month: number; day: number } | null {
  const english = text.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*(\d{1,2})\b/i);
  if (english) return { month: MONTHS.indexOf(english[1].slice(0, 3).toLowerCase()) + 1, day: Number(english[2]) };
  const compact = text.match(/^(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)(\d{1,2})$/i);
  if (compact) return { month: MONTHS.indexOf(compact[1].slice(0, 3).toLowerCase()) + 1, day: Number(compact[2]) };
  const chinese = text.match(/(\d{1,2})\s*月\s*(\d{1,2})/);
  if (chinese) return { month: Number(chinese[1]), day: Number(chinese[2]) };
  const slash = text.match(/(?:^|[^\d])(\d{1,2})\/(\d{1,2})(?:[^\d]|$)/);
  if (slash) return { month: Number(slash[1]), day: Number(slash[2]) };
  return null;
}

/** Parse a YYYY-MM-DD start date (local midnight); null when absent/invalid. */
export function tripStart(trip: Pick<TripBook, "startDate">): Date | null {
  const match = (trip.startDate || "").trim().match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

function tripYear(trip: TripBook): number {
  const start = tripStart(trip);
  if (start) return start.getFullYear();
  const found = `${trip.subtitle} ${trip.title} ${trip.footer}`.match(/20\d{2}/);
  return found ? Number(found[0]) : new Date().getFullYear();
}

export function dayDates(trip: TripBook): Array<Date | null> {
  const start = tripStart(trip);
  if (start) {
    // startDate wins: a label date is only trusted when it lands on/after the
    // start (gaps allowed); otherwise day N = start + N.
    let previous: Date | null = null;
    return trip.days.map((day, index) => {
      const fallback = new Date(start.getFullYear(), start.getMonth(), start.getDate() + index);
      const parsed = monthDay(`${day.label} ${day.title}`) || monthDay(day.id);
      let date = fallback;
      if (parsed && parsed.month >= 1 && parsed.day >= 1 && parsed.day <= 31) {
        let year = (previous || start).getFullYear();
        let guess = new Date(year, parsed.month - 1, parsed.day);
        if (guess < (previous || start)) guess = new Date((year += 1), parsed.month - 1, parsed.day);
        const sane = guess.getMonth() === parsed.month - 1 && guess.getTime() - start.getTime() < 120 * 86_400_000;
        if (sane && (!previous || guess > previous)) date = guess;
      }
      if (previous && date <= previous) date = new Date(previous.getFullYear(), previous.getMonth(), previous.getDate() + 1);
      previous = date;
      return date;
    });
  }
  let year = tripYear(trip);
  let previous: Date | null = null;
  return trip.days.map((day) => {
    const parsed = monthDay(`${day.label} ${day.title}`) || monthDay(day.id);
    if (!parsed || parsed.month < 1 || parsed.day < 1 || parsed.day > 31) return null;
    let date = new Date(year, parsed.month - 1, parsed.day);
    if (date.getMonth() !== parsed.month - 1) return null;
    if (previous && date < previous) {
      year += 1;
      date = new Date(year, parsed.month - 1, parsed.day);
    }
    previous = date;
    return date;
  });
}

export function tripTiming(trip: TripBook, now = new Date()): TripTiming | null {
  const dates = dayDates(trip);
  const known = dates.filter((date): date is Date => date instanceof Date);
  if (!known.length) return null;
  const today = startOfDay(now).getTime();
  const start = startOfDay(known[0]).getTime();
  const end = startOfDay(known[known.length - 1]).getTime();
  if (today < start) return { kind: "soon", days: Math.round((start - today) / 86_400_000) };
  if (today > end) return { kind: "done" };
  const index = dates.findIndex((date) => date && startOfDay(date).getTime() === today);
  const day = trip.days[index] || trip.days[0];
  return { kind: "now", index: Math.max(index, 0), total: trip.days.length, dayId: day.id };
}

export function todayDay(trip: TripBook, now = new Date()): TripDay | null {
  const timing = tripTiming(trip, now);
  if (timing?.kind !== "now") return null;
  return trip.days.find((day) => day.id === timing.dayId) || null;
}

export function timingLabel(timing: TripTiming | null): string {
  if (!timing) return "";
  if (timing.kind === "soon") return `仲有 ${timing.days} 日`;
  if (timing.kind === "now") return `今日 · 第 ${timing.index + 1} 日`;
  return "已結束";
}

export function mapLink(spot: TripSpot): string {
  if (spot.mapsUrl) return spot.mapsUrl;
  if (typeof DOMParser !== "undefined" && spot.html) {
    const doc = new DOMParser().parseFromString(spot.html, "text/html");
    const link = [...doc.querySelectorAll("a")].find((anchor) =>
      /google\.com\/maps|maps\.app\.goo\.gl/i.test(anchor.getAttribute("href") || ""),
    );
    const href = link?.getAttribute("href");
    if (href) return href;
  }
  const query = (spot.address || spot.name).trim();
  if (!query) return "";
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function sanitizeHtml(html: string): string {
  if (!html) return "";
  const linked = html.replace(
    /\[([^\]\n]{1,120})\]\((https?:\/\/[^)\s]+)\)/g,
    '<a href="$2" target="_blank" rel="noopener">$1</a>',
  );
  if (typeof DOMParser === "undefined") return linked;
  const doc = new DOMParser().parseFromString(linked, "text/html");
  doc.querySelectorAll("script,iframe,object,embed,link,meta,style").forEach((node) => {
    node.remove();
  });
  for (const details of [...doc.querySelectorAll("details")]) {
    details.querySelector("summary")?.remove();
    const parent = details.parentNode;
    if (!parent) continue;
    while (details.firstChild) parent.insertBefore(details.firstChild, details);
    details.remove();
  }
  doc.querySelectorAll("*").forEach((el) => {
    for (const attr of [...el.attributes]) {
      const name = attr.name.toLowerCase();
      const value = attr.value.trim();
      if (name.startsWith("on") || name === "srcdoc") {
        el.removeAttribute(attr.name);
        continue;
      }
      if ((name === "href" || name === "src") && /^javascript:/i.test(value)) {
        el.removeAttribute(attr.name);
        continue;
      }
      if ((name === "href" || name === "src") && value.includes("?")) {
        const cut = value.indexOf("?", value.indexOf("?") + 1);
        if (cut > 0) el.setAttribute(attr.name, value.slice(0, cut));
      }
    }
  });
  tidyRoot(doc.body);
  return doc.body.innerHTML;
}

function rationalePlain(html: string): string {
  if (typeof DOMParser !== "undefined") {
    const doc = new DOMParser().parseFromString(html, "text/html");
    return (doc.body.textContent || "").replace(/\s+/g, " ").trim();
  }
  return html
    .replace(/<[^>]+>/g, " ")
    .replace(/&/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function rationaleChunks(body: string): string[] {
  const date = "Day\\s*\\d+|Dec\\s*\\d+|Nov\\s*\\d+|Oct\\s*\\d+|\\d{1,2}\\/\\d{1,2}";
  const byDateBreak = body.split(new RegExp(`；(?=\\s*(?:${date}))`)).map((part) => part.trim()).filter(Boolean);
  if (byDateBreak.length > 1) return byDateBreak;
  return body.split("。").map((part) => part.trim()).filter(Boolean);
}

export function shapeRationale(html: string): { title: string; summary: string; points: RationalePoint[] } {
  let body = rationalePlain(html).replace(/^點解咁排（[^）]*）\s*/, "");
  let summary = "";
  const colon = body.indexOf("：");
  const firstDate = body.search(/Day\s*\d|Dec\s*\d|Nov\s*\d|Oct\s*\d|\d{1,2}\/\d{1,2}/);
  if (colon > 0 && (firstDate < 0 || colon < firstDate)) {
    summary = body.slice(0, colon).replace(/排嘅$/, "").replace(/^成個.+?係按/, "按").replace(/\s+/g, "").trim();
    body = body.slice(colon + 1).trim();
  }
  const points = rationaleChunks(body).map((chunk) => {
    const matched = chunk.match(/^(Day\s*\d+|Dec\s*\d{1,2}(?:（[^）]+）)?|Nov\s*\d{1,2}(?:（[^）]+）)?|Oct\s*\d{1,2}(?:（[^）]+）)?|\d{1,2}\/\d{1,2})/);
    if (!matched) return { label: "", text: chunk };
    const label = matched[1].replace(/\s+/g, "").replace(/^(Day)(\d)/, "$1 $2");
    const text = chunk
      .slice(matched[0].length)
      .replace(/^[（(][^）)]{0,16}[）)]/, "")
      .replace(/^[：:\s]+/, "")
      .trim();
    return { label, text };
  });
  return { title: "點解咁排", summary, points: points.filter((point) => point.text) };
}

function cleanFact(value: string): string {
  return value.replace(/\s+/g, " ").replace(/^[：:\s]+/, "").trim();
}

function valueAfter(text: string, labels: string[]): string {
  for (const label of labels) {
    const at = text.indexOf(label);
    if (at >= 0) return cleanFact(text.slice(at + label.length));
  }
  return "";
}

export function fillSpotFacts(
  html: string,
  current: { hours: string; address: string; price: string },
): { hours: string; address: string; price: string; html: string } {
  if (!html || typeof DOMParser === "undefined") return { ...current, html };
  const doc = new DOMParser().parseFromString(`<div id="facts">${html}</div>`, "text/html");
  const root = doc.getElementById("facts");
  if (!root) return { ...current, html };
  const deep = [...root.querySelectorAll(".deep")];
  deep.forEach((node) => node.remove());
  let hours = current.hours;
  let address = current.address;
  let price = current.price;
  for (const el of [...root.querySelectorAll("li, p")]) {
    if (!(el instanceof HTMLElement) || el.querySelector("li, p")) continue;
    const text = (el.textContent || "").replace(/\s+/g, " ").trim();
    if (!text) continue;
    if (!hours && /開放時間|營業時間/.test(text)) {
      hours = valueAfter(text, ["開放時間", "營業時間"]);
      el.remove();
      continue;
    }
    if (!address && text.indexOf("地址") >= 0 && text.indexOf("地址") < 12) {
      address = valueAfter(text, ["地址"]);
      el.remove();
      continue;
    }
    if (!price && /門票|票價|費用|價錢|人均/.test(text)) {
      const value = valueAfter(text, ["門票", "票價", "費用", "價錢", "人均"]);
      if (value && /免費|免票|¥|€|\$/.test(value)) {
        price = value;
        el.remove();
      }
    }
  }
  if (!hours) {
    for (const el of [...root.querySelectorAll("li")]) {
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      const time = text.match(/(\d{1,2}:\d{2}\s*[–\-至到]\s*\d{1,2}:\d{2})/);
      if (!time || !/時段|開門|亮燈|開放|營業/.test(text)) continue;
      hours = time[1].replace(/\s+/g, "");
      break;
    }
  }
  if (!hours && /24\s*小時|通宵/.test(`${root.textContent || ""} ${deep.map((node) => node.textContent || "").join(" ")}`)) {
    hours = "24小時";
  }
  deep.forEach((node) => root.append(node));
  return { hours, address, price, html: root.innerHTML };
}

function normalizeTone(tone: string): string {
  const value = tone.trim().toLowerCase();
  if (value === "ok" || value === "yes" || value === "go") return "ok";
  if (value === "no" || value === "closed" || value === "stop") return "no";
  if (value === "na" || value === "optional" || value === "maybe") return "na";
  return "";
}

function parseSun(day: Record<string, unknown>): TripSun {
  const raw = day.sun && typeof day.sun === "object" ? (day.sun as Record<string, unknown>) : {};
  const sun = {
    sunrise: asString(raw.sunrise).trim(),
    sunset: asString(raw.sunset).trim(),
    sunriseCity: asString(raw.sunriseCity).trim(),
    sunsetCity: asString(raw.sunsetCity).trim(),
  };
  if (sun.sunrise || sun.sunset) return sun;
  const text = asString(day.sunHtml).replace(/<[^>]+>/g, " ");
  const times = [...text.matchAll(/(\d{1,2}:\d{2})/g)].map((match) => match[1]);
  return { ...sun, sunrise: times[0] || "", sunset: times[1] || "" };
}

export function sunLine(day: TripDay): string {
  const riseCity = day.sun.sunriseCity ? cityLabel(day.sun.sunriseCity) : "";
  const setCity = day.sun.sunsetCity ? cityLabel(day.sun.sunsetCity) : "";
  const rise = day.sun.sunrise ? `日出 ${day.sun.sunrise}${riseCity ? `（${riseCity}）` : ""}` : "";
  const set = day.sun.sunset ? `日落 ${day.sun.sunset}${setCity ? `（${setCity}）` : ""}` : "";
  return [rise, set].filter(Boolean).join(" · ");
}


function parseBookingStatus(value: unknown): BookingStatus | undefined {
  const raw = asString(value).trim().toLowerCase();
  if (raw === "booked" || raw === "needed") return raw;
  return undefined;
}

function parseCallouts(value: unknown): TripCallout[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const text = asString(row.text).trim();
    if (!text) return [];
    const tone = asString(row.tone).trim() === "warning" ? "warning" : "info";
    const lead = asString(row.lead).trim();
    const out: TripCallout = { tone, text };
    if (lead) out.lead = lead;
    return [out];
  });
}

function parseAnchors(value: unknown): TripAnchor[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    const label = asString(row.label).trim().slice(0, 80);
    if (!label) return [];
    const out: TripAnchor = { label };
    const icon = asString(row.icon).trim().slice(0, 8);
    if (icon) out.icon = icon;
    const detail = asString(row.detail).trim().slice(0, 120);
    if (detail) out.detail = detail;
    const dayId = asString(row.dayId).trim().slice(0, 80);
    if (dayId) out.dayId = dayId;
    return [out];
  }).slice(0, 12);
}

function parseBudget(value: unknown): TripBudget | undefined {
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const row = value as Record<string, unknown>;
  const total = asString(row.total).trim().slice(0, 80);
  if (!total) return undefined;
  const out: TripBudget = { total };
  const note = asString(row.note).trim().slice(0, 200);
  if (note) out.note = note;
  if (Array.isArray(row.parts)) {
    const parts = row.parts.flatMap((item) => {
      if (!item || typeof item !== "object") return [];
      const part = item as Record<string, unknown>;
      const label = asString(part.label).trim().slice(0, 40);
      if (!label) return [];
      const entry: { label: string; amount?: string; share?: number } = { label };
      const amount = asString(part.amount).trim().slice(0, 40);
      if (amount) entry.amount = amount;
      const share = typeof part.share === "number" ? part.share : Number(part.share);
      if (Number.isFinite(share) && share > 0) entry.share = Math.min(100, share);
      return [entry];
    }).slice(0, 8);
    if (parts.length) out.parts = parts;
  }
  return out;
}

function parseCities(value: unknown, fallback: string): string[] | undefined {
  const raw = Array.isArray(value) ? value : [];
  const cities = raw.map((item) => asString(item).trim()).filter(Boolean);
  if (!cities.length) return undefined;
  const seen = new Set<string>();
  const out: string[] = [];
  for (const city of [...cities, fallback]) {
    const key = city.toLowerCase();
    if (!city || seen.has(key)) continue;
    seen.add(key);
    out.push(city);
  }
  return out.length ? out : undefined;
}

function applyEntryExtras<T extends { badge: string; name: string; html: string }>(row: Record<string, unknown>, out: T): T {
  const status = parseBookingStatus(row.bookingStatus);
  if (status) (out as T & { bookingStatus?: BookingStatus }).bookingStatus = status;
  const at = asString(row.at).trim();
  if (at) (out as T & { at?: string }).at = at.slice(0, 40);
  const callouts = parseCallouts(row.callouts);
  if (callouts.length) (out as T & { callouts?: TripCallout[] }).callouts = callouts;
  return out;
}

function parseEntryFields(item: Record<string, unknown>): Omit<TripSpot, "id"> {
  const rawHtml = asString(item.html);
  let name = asString(item.name).trim();
  let badge = asString(item.badge).trim();
  if ((!name || !badge) && typeof DOMParser !== "undefined" && rawHtml.includes("<summary")) {
    const doc = new DOMParser().parseFromString(rawHtml, "text/html");
    const summary = doc.querySelector("summary");
    if (!name) name = summary?.querySelector(".spotname")?.textContent?.trim() || "";
    if (!badge) badge = summary?.querySelector(".badge")?.textContent?.trim() || "";
  }
  const html = sanitizeHtml(rawHtml);
  const facts = fillSpotFacts(html, {
    hours: asString(item.hours).trim(),
    address: asString(item.address).trim(),
    price: asString(item.price).trim(),
  });
  const out: Omit<TripSpot, "id"> = {
    name,
    badge,
    tone: normalizeTone(asString(item.tone)),
    hours: facts.hours,
    address: facts.address,
    price: facts.price,
    image: asString(item.image).trim(),
    refLink: asString(item.refLink).trim(),
    refLabel: asString(item.refLabel).trim(),
    html: facts.html,
  };
  const dwell = clampDwell(item.dwellMin);
  if (dwell) out.dwellMin = dwell;
  const maps = safeMapsUrl(item.mapsUrl);
  if (maps) out.mapsUrl = maps;
  applyEntryExtras(item, out);
  return out;
}

/** Dwell minutes clamped to 0–720 (whole minutes). 0 means "not set". */
export function clampDwell(value: unknown): number {
  const num = typeof value === "number" ? value : typeof value === "string" && value.trim() ? Number(value) : NaN;
  if (!Number.isFinite(num) || num <= 0) return 0;
  return Math.min(720, Math.round(num));
}

function safeMapsUrl(value: unknown): string {
  const url = asString(value).trim();
  if (!/^https:\/\//i.test(url) || url.length > 600) return "";
  return /(?:google\.[^/]+\/maps|maps\.google\.|maps\.app\.goo\.gl|goo\.gl\/maps)/i.test(url) ? url : "";
}

function parseMeals(value: unknown, dayId: string): TripMeal[] {
  if (!Array.isArray(value)) return [];
  let kept = 0;
  return value.flatMap((item) => {
    const row = (item || {}) as Record<string, unknown>;
    const place = asString(row.place).trim();
    const note = asString(row.note).trim();
    if (!place && !note) return [];
    kept += 1;
    const entry = parseEntryFields(row);
    return [
      {
        id: asString(row.id).trim() || `${dayId}-meal-${kept}`,
        slot: asString(row.slot).trim(),
        place,
        note,
        name: entry.name || place,
        badge: entry.badge,
        tone: entry.tone,
        hours: entry.hours,
        address: entry.address,
        price: entry.price,
        image: entry.image,
        refLink: entry.refLink,
        refLabel: entry.refLabel,
        html: entry.html,
        ...(entry.dwellMin ? { dwellMin: entry.dwellMin } : {}),
        ...(entry.mapsUrl ? { mapsUrl: entry.mapsUrl } : {}),
        ...(entry.bookingStatus ? { bookingStatus: entry.bookingStatus } : {}),
        ...(entry.at ? { at: entry.at } : {}),
        ...(entry.callouts ? { callouts: entry.callouts } : {}),
      },
    ];
  });
}

function parseHotels(value: unknown, dayId: string): TripHotel[] {
  if (!Array.isArray(value)) return [];
  let kept = 0;
  return value.flatMap((item) => {
    const row = (item || {}) as Record<string, unknown>;
    const entry = parseEntryFields(row);
    if (!entry.name) return [];
    kept += 1;
    return [{ id: asString(row.id).trim() || `${dayId}-hotel-${kept}`, ...entry }];
  });
}

function parseTimeline(value: unknown, spots: TripSpot[], meals: TripMeal[], hotels: TripHotel[]): string[] {
  if (!Array.isArray(value)) return [];
  const known = new Set([
    ...spots.map((spot) => spot.id),
    ...meals.map((meal) => meal.id),
    ...hotels.map((hotel) => hotel.id),
  ]);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const entryId = asString(item).trim();
    // Unknown id or duplicate: the timeline can't be trusted — fall back to the legacy render path.
    if (!entryId || !known.has(entryId) || seen.has(entryId)) return [];
    seen.add(entryId);
    out.push(entryId);
  }
  // Defensive: append any entry the timeline forgot (new JSONs list every entry).
  for (const entry of [...spots, ...meals, ...hotels]) {
    if (!seen.has(entry.id)) out.push(entry.id);
  }
  return out;
}

function parseFoodPlaces(value: unknown): FoodPlace[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = (item || {}) as Record<string, unknown>;
    const name = asString(row.name).trim();
    if (!name) return [];
    const links = Array.isArray(row.links)
      ? row.links.flatMap((link) => {
          const entry = (link || {}) as Record<string, unknown>;
          const href = asString(entry.href).trim();
          if (!/^https?:/i.test(href)) return [];
          return [{ label: asString(entry.label).trim() || "連結", href }];
        })
      : [];
    const lines = Array.isArray(row.lines) ? row.lines.map((line) => asString(line).trim()).filter(Boolean) : [];
    return [{ name, city: asString(row.city).trim().toLowerCase(), address: asString(row.address).trim(), lines, links }];
  });
}

function normName(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/&/g, "")
    .replace(/[^a-z0-9\u3040-\u30ff\u4e00-\u9fff]/g, "");
}

function splitPlace(value: string): { name: string; address: string } {
  const text = value.replace(/\s+/g, " ").trim();
  const matched = text.match(/^(.{2,48}?)（(.+)）$/);
  if (!matched) return { name: text, address: "" };
  return { name: matched[1].trim(), address: matched[2].trim() };
}

function looksLikePlace(name: string): boolean {
  const text = name.trim();
  if (text.length < 2 || text.length > 48) return false;
  if (/[。！？]/.test(text)) return false;
  if (/^[€¥$0-9]/.test(text)) return false;
  if (/^(必試|午餐|晚餐|早餐|下午茶|輕晚餐|早午餐|宵夜|備選|人均|已定|唔|企|坐)/.test(text)) return false;
  if (/說明|文化|地圖|小費/.test(text)) return false;
  return true;
}

function cityHint(text: string): string {
  if (/米蘭|milan/i.test(text)) return "milan";
  if (/佛羅倫斯|florence|firenze/i.test(text)) return "florence";
  if (/馬德里|madrid/i.test(text)) return "madrid";
  if (/大阪|osaka/i.test(text)) return "osaka";
  if (/京都|kyoto/i.test(text)) return "kyoto";
  if (/東京|tokyo/i.test(text)) return "tokyo";
  return "";
}

function linksIn(root: ParentNode): FoodLink[] {
  return [...root.querySelectorAll("a")]
    .flatMap((link) => {
      if (link.querySelector("img")) return [];
      const href = link.getAttribute("href") || "";
      if (!/^https?:/i.test(href)) return [];
      const raw = (link.textContent || "").replace(/\s+/g, "");
      const label = /地圖|map/i.test(raw) ? "地圖" : /評論|tripadvisor/i.test(raw) ? "評論" : /官|網站|web/i.test(raw) ? "官網" : raw.slice(0, 8) || "連結";
      return [{ label, href }];
    })
    .filter((link, index, all) => all.findIndex((item) => item.href === link.href) === index)
    .slice(0, 3);
}

function linesIn(root: ParentNode): string[] {
  return [...root.querySelectorAll("li")]
    .map((item) => (item.textContent || "").replace(/\s+/g, " ").trim())
    .filter((line) => line && line.length < 180)
    .slice(0, 6);
}

export function foodCatalog(html: string, seeded: FoodPlace[] = []): FoodPlace[] {
  if (seeded.length) return seeded;
  if (!html || typeof DOMParser === "undefined") return [];
  const doc = new DOMParser().parseFromString(`<div id="food-root">${html}</div>`, "text/html");
  const root = doc.getElementById("food-root");
  if (!root) return [];
  const places: FoodPlace[] = [];
  let city = "";
  const own = (el: Element) =>
    [...el.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent || "")
      .join("")
      .replace(/\s+/g, " ")
      .trim();

  const push = (name: string, address: string, lines: string[], links: FoodLink[]) => {
    if (!looksLikePlace(name)) return;
    if (places.some((place) => place.name === name && place.address === address)) return;
    places.push({ name, city, address, lines: lines.filter((line) => !line.startsWith(name)), links });
  };

  for (const el of [...root.querySelectorAll("h2, h3, h4, p, li")]) {
    if (el.tagName === "H2" || el.tagName === "H3") {
      const found = cityHint(el.textContent || "");
      if (found) city = found;
      continue;
    }
    if (el.tagName === "H4") {
      const split = splitPlace(own(el) || (el.textContent || ""));
      if (!looksLikePlace(split.name) || !split.address) continue;
      const lines: string[] = [];
      const links: FoodLink[] = [];
      let sib = el.nextElementSibling;
      while (sib && !["H2", "H3", "H4"].includes(sib.tagName)) {
        if (sib.classList.contains("restextra")) links.push(...linksIn(sib));
        else if (sib.tagName === "P") {
          const text = (sib.textContent || "").replace(/\s+/g, " ").trim();
          if (text) lines.push(text);
        } else if (sib.tagName === "UL" || sib.tagName === "OL") lines.push(...linesIn(sib));
        sib = sib.nextElementSibling;
      }
      push(split.name, split.address, lines, links);
      continue;
    }
    const strong = el.querySelector(":scope > strong");
    const lead = [...el.childNodes].find((node) => node.nodeType !== Node.TEXT_NODE || (node.textContent || "").trim());
    if (!strong || lead !== strong) continue;
    const split = splitPlace((strong.textContent || "").replace(/\s+/g, " ").trim());
    const after = own(el);
    const paren = (after.match(/（([^）]+)）/) || [])[1] || "";
    const rawAddress = split.address || paren;
    const address = /^(day|dec|\d|早餐|午餐|晚餐|下午茶)/i.test(rawAddress) ? "" : rawAddress;
    if (!looksLikePlace(split.name)) continue;
    const lines: string[] = [];
    const links: FoodLink[] = [];
    if (el.tagName === "LI") {
      const text = (el.textContent || "").replace(/\s+/g, " ").trim();
      const rest = text.replace(split.name, "").replace(/^（[^）]*）/, "").replace(/^[：:\-—\s]+/, "").trim();
      if (rest) lines.push(rest);
      const extra = el.nextElementSibling;
      if (extra?.classList.contains("restextra")) links.push(...linksIn(extra));
      links.push(...linksIn(el));
    } else {
      let sib = el.nextElementSibling;
      while (sib && !["H2", "H3", "H4"].includes(sib.tagName) && !(sib.tagName === "P" && sib.querySelector(":scope > strong"))) {
        if (sib.classList.contains("restextra")) links.push(...linksIn(sib));
        else if (sib.tagName === "UL" || sib.tagName === "OL") lines.push(...linesIn(sib));
        else if (sib.tagName === "P") {
          const text = (sib.textContent || "").replace(/\s+/g, " ").trim();
          if (text) lines.push(text);
        }
        sib = sib.nextElementSibling;
      }
    }
    push(split.name, address, lines, links);
  }
  return places;
}

function mealSlot(title: string, note: string): string {
  const matched = title.match(/^(輕晚餐|下午茶|早午餐|早餐|午餐|晚餐|宵夜)/);
  if (matched) return matched[1];
  const blob = `${title} ${note}`;
  return (["輕晚餐", "下午茶", "早午餐", "早餐", "午餐", "晚餐", "宵夜"].find((slot) => blob.includes(slot)) || "");
}

function candidates(title: string, note: string): string[] {
  const head = splitPlace(title).name.trim();
  const parts = `${title} ${note}`.split(/[／/、,，]/).map((part) => splitPlace(part).name.trim());
  return [...new Set([head, ...parts])].filter(looksLikePlace);
}

function pickPlace(query: string, places: FoodPlace[], city: string): FoodPlace | null {
  const wanted = normName(splitPlace(query).name);
  const tokens = [...new Set(query.split(/[\s／/、,，嘅的]/).map((part) => normName(splitPlace(part).name)).filter((part) => part.length >= 4))];
  const ranked = places
    .map((place) => {
      const name = normName(place.name);
      let score = 0;
      if (wanted.length >= 3 && (name === wanted || name.includes(wanted) || wanted.includes(name))) score = 100 - Math.abs(name.length - wanted.length);
      else {
        const hit = tokens.filter((token) => name.includes(token)).sort((a, b) => b.length - a.length)[0];
        if (hit && hit.length >= name.length * 0.45) score = hit.length;
      }
      return { place, score };
    })
    .filter((item) => item.score > 0);
  const local = ranked.filter((item) => !item.place.city || item.place.city === city);
  const pool = city && local.length ? local : ranked;
  pool.sort((a, b) => b.score - a.score);
  return pool[0]?.place || null;
}

export function dayMenu(day: TripDay, guide?: TripGuide): DayMeal[] {
  const catalog = foodCatalog(guide?.html || "", guide?.places || []);
  const city = day.city.trim().toLowerCase();
  const rows = day.meals.length
    ? day.meals.map((meal) => ({ slot: meal.slot, title: meal.place || meal.note, note: meal.note, queries: [meal.place].filter(Boolean) }))
    : dishesFromHtml(day.foodHtml);
  return rows
    .map((row) => {
      const places: FoodPlace[] = [];
      for (const query of row.queries) {
        const place = pickPlace(query, catalog, city);
        if (place && !places.some((item) => item.name === place.name && item.address === place.address)) places.push(place);
      }
      for (const place of catalog) {
        if (places.length >= 3) break;
        if (city && place.city && place.city !== city) continue;
        const blob = normName(`${row.title} ${row.note}`);
        const name = normName(place.name);
        const tokens = place.name
          .split(/\s+/)
          .map((part) => normName(part))
          .filter((part) => part.length >= 5 && !["coffee", "caffe", "hotel"].includes(part));
        const hit = (name.length >= 4 && blob.includes(name)) || tokens.some((token) => blob.includes(token));
        if (!hit) continue;
        if (!places.some((item) => item.name === place.name && item.address === place.address)) places.push(place);
      }
      return { slot: row.slot, title: row.title, note: row.note, places };
    })
    .filter((row) => row.title || row.note || row.places.length);
}

export type SouvenirItem = { name: string; detail: string; links: FoodLink[] };

export function daySouvenirs(day: TripDay, guide?: TripGuide): { items: SouvenirItem[]; notes: string[] } {
  const empty = { items: [] as SouvenirItem[], notes: [] as string[] };
  const html = guide?.html || "";
  if (!html || typeof DOMParser === "undefined") return empty;
  const doc = new DOMParser().parseFromString(`<div id="souv">${html}</div>`, "text/html");
  const root = doc.getElementById("souv");
  if (!root) return empty;
  const city = day.city.trim().toLowerCase();
  type Section = { city: string; items: SouvenirItem[]; notes: string[] };
  const sections: Section[] = [];
  // Each city section is an <h3> naming the city followed by an <ol> of items.
  for (const head of [...root.querySelectorAll("h3")]) {
    let list: HTMLOListElement | null = null;
    let sib = head.nextElementSibling;
    while (sib && sib.tagName !== "H3") {
      if (sib.tagName === "OL") {
        list = sib as HTMLOListElement;
        break;
      }
      sib = sib.nextElementSibling;
    }
    if (!list) continue;
    const items: SouvenirItem[] = [...list.querySelectorAll(":scope > li")].map((li) => {
      const strong = li.querySelector(":scope > strong");
      const name = (strong?.textContent || "").replace(/\s+/g, " ").trim();
      const clone = li.cloneNode(true) as HTMLElement;
      clone.querySelectorAll(".restlinks").forEach((node) => node.remove());
      const whole = (clone.textContent || "").replace(/\s+/g, " ").trim();
      const detail = whole.replace(name, "").replace(/^[：:\-—\s]+/, "").trim();
      return { name: name || whole, detail, links: linksIn(li) };
    });
    // Trailing tip paragraphs after the list, up to the next <h3> / <hr>.
    const notes: string[] = [];
    let tail = list.nextElementSibling;
    while (tail && tail.tagName !== "H3") {
      if (tail.tagName === "HR") break;
      if (tail.tagName === "P") {
        const text = (tail.textContent || "").replace(/\s+/g, " ").trim();
        if (text && !text.startsWith("小總結")) notes.push(text);
      }
      tail = tail.nextElementSibling;
    }
    sections.push({ city: cityHint(head.textContent || ""), items, notes });
  }
  if (!sections.length) return empty;
  const local = city ? sections.find((section) => section.city === city) : undefined;
  if (local) return local;
  const blank = sections.find((section) => !section.city);
  if (blank) return blank;
  // No city match: show everything rather than an empty box.
  return {
    items: sections.flatMap((section) => section.items),
    notes: sections.flatMap((section) => section.notes),
  };
}

const PLACE_GENERIC = new Set([
  "museo",
  "pinacoteca",
  "basilica",
  "galleria",
  "piazza",
  "hotel",
  "grand",
  "novotel",
  "teatro",
  "parque",
  "parco",
  "tour",
  "santa",
  "maria",
  "della",
  "degli",
  "delle",
  "centro",
  "center",
  "madrid",
  "milan",
  "milano",
  "florence",
  "firenze",
]);

function nameBits(value: string): string[] {
  const plain = value.replace(/[（）()]/g, " ");
  return [...new Set(plain.split(/[\s→＋+／/、,，·・\-—:：&]+/).map((part) => normName(part)))].filter((bit) => {
    if (!bit || PLACE_GENERIC.has(bit)) return false;
    if (/[\u4e00-\u9fff]/.test(bit)) return bit.length >= 2;
    return bit.length >= 4;
  });
}

function overlaps(bit: string, other: string): boolean {
  if (bit === other) return true;
  const min = /[\u4e00-\u9fff]/.test(`${bit}${other}`) ? 2 : 5;
  return bit.length >= min && other.length >= min && (bit.includes(other) || other.includes(bit));
}

function sharedBits(a: string, b: string): string[] {
  const right = nameBits(b);
  return nameBits(a).filter((bit) => right.some((other) => overlaps(bit, other)));
}

function landingSpot(to: string, spots: TripSpot[]): string {
  const ranked = spots
    .map((spot) => ({ name: spot.name, score: sharedBits(to, spot.name).reduce((sum, bit) => sum + bit.length, 0) }))
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
  if (!ranked.length || ranked.length > 1 && ranked[0].score === ranked[1].score) return "";
  return ranked[0].name;
}

function samePlace(a: string, b: string): boolean {
  const left = nameBits(a);
  const right = nameBits(b);
  if (!left.length || !right.length) return false;
  return left.some((bit) =>
    right.some((other) => bit === other || (bit.length >= 5 && other.length >= 5 && (bit.includes(other) || other.includes(bit)))),
  );
}

function parseRides(value: unknown): Ride[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const row = (item || {}) as Record<string, unknown>;
    const from = asString(row.from).trim();
    const to = asString(row.to).trim();
    if (!from || !to) return [];
    const detail = asString(row.detail).trim();
    const travel = clampTravel(row.travelMin) || minutesFromDetail(detail);
    const ride: Ride = {
      from,
      to,
      mode: asString(row.mode).trim(),
      detail,
      price: asString(row.price).trim(),
      note: asString(row.note).trim(),
      spot: asString(row.spot).trim(),
      entry: asString(row.entry).trim(),
    };
    if (travel) ride.travelMin = travel;
    const buffer = clampTravel(row.bufferMin);
    if (buffer) ride.bufferMin = buffer;
    const status = parseBookingStatus(row.bookingStatus);
    if (status) ride.bookingStatus = status;
    const at = asString(row.at).trim();
    if (at) ride.at = at.slice(0, 40);
    const callouts = parseCallouts(row.callouts);
    if (callouts.length) ride.callouts = callouts;
    return [ride];
  });
}

function rideMode(text: string): string {
  const start = text.split(/—|或/)[0].trim().slice(0, 48);
  if (/飛機|航班/.test(start)) return "飛機";
  if (/火車|特快|高鐵|Express|FR\d/i.test(start)) return "火車";
  if (/巴士|公車|電車|有軌/.test(start)) return "巴士";
  if (/的士|計程車|taxi/i.test(start)) return "的士";
  if (/地鐵|捷運/.test(start)) return "地鐵";
  if (/船|渡輪/.test(start)) return "船";
  if (/步行|行路|🚶/.test(start)) return "步行";
  return "";
}

function ridesFromHtml(html: string, spots: TripSpot[]): Ride[] {
  if (!html || typeof DOMParser === "undefined") return [];
  const doc = new DOMParser().parseFromString(`<div id="legs">${html}</div>`, "text/html");
  const root = doc.getElementById("legs");
  if (!root) return [];
  return [...root.querySelectorAll("li")].flatMap((item) => {
    const strong = item.querySelector("strong");
    const title = (strong?.textContent || "").replace(/\s+/g, " ").trim();
    const ends = title.split(/\s*→\s*/).map((part) => part.trim()).filter(Boolean);
    if (ends.length < 2) return [];
    const rest = (item.textContent || "").replace(title, "").replace(/\s+/g, " ").trim();
    const [lead, ...more] = rest.split(/🕐|✅|⚠️/);
    const mode = rideMode(lead || "");
    const detail = (lead || "").replace(/^\p{Extended_Pictographic}\uFE0F?\s*/u, "").replace(new RegExp(`^${mode}`), "").trim();
    const landed = landingSpot(ends[ends.length - 1], spots);
    return [
      {
        from: ends[0],
        to: ends[ends.length - 1],
        mode,
        detail,
        price: "",
        note: more.join(" ").replace(/\s+/g, " ").trim(),
        spot: landed,
        entry: "",
      },
    ];
  });
}

function attachRides(days: TripDay[], blocks: { heading: string; html: string }[]): TripDay[] {
  return days.map((day) => {
    if (day.timeline.length) {
      // New-format day: ride.entry ids are authoritative. Resolve a legacy
      // spot-name-only ride to its entry id, and clear stale names/ids so a
      // meal is never fuzzy-matched onto a sight (or vice versa).
      const byId = new Map<string, string>([
        ...day.spots.map((spot) => [spot.id, spot.name] as [string, string]),
        ...day.meals.map((meal) => [meal.id, meal.name] as [string, string]),
        ...day.hotels.map((hotel) => [hotel.id, hotel.name] as [string, string]),
      ]);
      const byName = new Map<string, string>([
        ...day.spots.map((spot) => [spot.name, spot.id] as [string, string]),
        ...day.meals.map((meal) => [meal.name, meal.id] as [string, string]),
        ...day.hotels.map((hotel) => [hotel.name, hotel.id] as [string, string]),
      ]);
      return {
        ...day,
        rides: day.rides.map((ride) => {
          if (ride.entry) {
            if (byId.has(ride.entry)) return { ...ride, spot: byId.get(ride.entry) || "" };
            return { ...ride, entry: "", spot: "" };
          }
          if (ride.spot && byName.has(ride.spot)) return { ...ride, entry: byName.get(ride.spot) || "" };
          return { ...ride, spot: "" };
        }),
      };
    }
    if (day.rides.length) {
      return {
        ...day,
        rides: day.rides.map((ride) => {
          if (!ride.spot) return ride;
          if (day.spots.some((spot) => spot.name === ride.spot)) return ride;
          const landed = day.spots.find((spot) => samePlace(ride.spot, spot.name));
          return { ...ride, spot: landed?.name || "" };
        }),
      };
    }
    const key = day.label.replace(/\s+/g, "");
    const block = blocks.find((item) => key && item.heading.replace(/\s+/g, "").includes(key.slice(0, 6)));
    return { ...day, rides: block ? ridesFromHtml(block.html, day.spots) : [] };
  });
}

export function dayKey(value: string): string {
  const slash = value.match(/(\d{1,2})\s*[/／.\-]\s*(\d{1,2})/);
  if (slash) return `m${Number(slash[1])}d${Number(slash[2])}`;
  const cn = value.match(/(\d{1,2})\s*月\s*(\d{1,2})/);
  if (cn) return `m${Number(cn[1])}d${Number(cn[2])}`;
  const matched = value.match(/([A-Za-z]+)\s*(\d{1,2})/);
  if (!matched) return "";
  return `${matched[1].toLowerCase()}${Number(matched[2])}`;
}

export function diningForSpot(spot: TripSpot, day: TripDay, guide?: TripGuide): FoodPlace[] {
  const full = foodCatalog(guide?.html || "", guide?.places || []);
  const local = full.filter((place) => !day.city || !place.city || place.city === day.city);
  // Transfer days (e.g. Dec 26 Florence→Madrid) carry spots from a second city;
  // if nothing matches locally, retry against the full catalog by exact name
  // only — token matches across cities are too noisy (e.g. "galleria").
  const found = matchDining(spot, local, true);
  return found.length ? found : matchDining(spot, full, false);
}

function matchDining(spot: TripSpot, catalog: FoodPlace[], allowTokens: boolean): FoodPlace[] {
  const blob = normName(`${spot.name} ${spot.html.replace(/<[^>]+>/g, " ")}`);
  // CJK names carry full meaning in 2–3 chars (道頓堀); don't apply the
  // Latin-oriented length bars to them.
  const longEnough = (value: string, bar: number) =>
    value.length >= bar || (value.length >= 3 && /[\u4e00-\u9fff]/.test(value));
  const found: FoodPlace[] = [];
  for (const place of catalog) {
    const name = normName(place.name);
    const tokens = allowTokens
      ? place.name
          .split(/\s+/)
          .map((part) => normName(part))
          .filter((part) => longEnough(part, 5) && !["coffee", "caffe", "hotel", "galleria"].includes(part))
      : [];
    const hit = (longEnough(name, 4) && blob.includes(name)) || tokens.some((token) => blob.includes(token));
    if (!hit) continue;
    if (!found.some((item) => item.name === place.name && item.address === place.address)) found.push(place);
  }
  return found.slice(0, 3);
}

function dishesFromHtml(html: string): { slot: string; title: string; note: string; queries: string[] }[] {
  if (!html || typeof DOMParser === "undefined") return [];
  const doc = new DOMParser().parseFromString(`<div id="dish">${html}</div>`, "text/html");
  const root = doc.getElementById("dish");
  if (!root) return [];
  return [...root.querySelectorAll("li")].flatMap((item) => {
    const strong = item.querySelector("strong");
    const title = (strong?.textContent || "").replace(/\s+/g, " ").trim();
    const whole = (item.textContent || "").replace(/\s+/g, " ").trim();
    const note = whole.replace(title, "").replace(/^[（(][^）)]*[）)]/, "").replace(/^[：:\-—\s]+/, "").trim();
    if (!title && !note) return [];
    return [{ slot: mealSlot(title, note), title: title || note, note, queries: candidates(title, note) }];
  });
}

function parseDay(value: unknown, index: number): TripDay {
  if (!value || typeof value !== "object") throw new Error(`第 ${index + 1} 日格式不正確`);
  const day = value as Record<string, unknown>;
  const id = asString(day.id).trim() || `day-${index + 1}`;
  const spotsRaw = Array.isArray(day.spots) ? day.spots : [];
  const imagesRaw = Array.isArray(day.images) ? day.images : [];
  const parsed: TripDay = {
    id,
    city: asString(day.city),
    label: asString(day.label, id),
    title: asString(day.title, id),
    leadHtml: sanitizeHtml(asString(day.leadHtml)),
    walkHtml: sanitizeHtml(asString(day.walkHtml)),
    foodHtml: sanitizeHtml(asString(day.foodHtml)),
    noteHtml: sanitizeHtml(asString(day.noteHtml)),
    sun: parseSun(day),
    meals: parseMeals(day.meals, id),
    hotels: parseHotels(day.hotels, id),
    rides: parseRides(day.rides),
    images: imagesRaw.map((image) => {
      const item = (image || {}) as Record<string, unknown>;
      return {
        src: asString(item.src),
        href: asString(item.href),
        alt: asString(item.alt),
        caption: cleanCredit(asString(item.caption)),
      };
    }),
    spots: (() => {
      let kept = 0;
      return spotsRaw.map((spot) => {
        const item = (spot || {}) as Record<string, unknown>;
        kept += 1;
        return {
          id: asString(item.id).trim() || `${id}-sight-${kept}`,
          ...parseEntryFields(item),
        };
      });
    })(),
    timeline: [],
  };
  const start = normalizeStartTime(day.startTime);
  if (start) parsed.startTime = start;
  const cities = parseCities(day.cities, parsed.city);
  if (cities) parsed.cities = cities;
  const callouts = parseCallouts(day.callouts);
  if (callouts.length) parsed.callouts = callouts;
  const summary = asString(day.summary).trim().slice(0, 200);
  if (summary) parsed.summary = summary;
  const photoHtml = sanitizeHtml(asString(day.photoHtml));
  if (photoHtml) parsed.photoHtml = photoHtml;
  // Timeline is validated against the parsed entries (unknown id / duplicate -> legacy path).
  parsed.timeline = parseTimeline(day.timeline, parsed.spots, parsed.meals, parsed.hotels);
  return parsed;
}

export function parseTripBook(value: unknown): TripBook {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new Error("行程檔要係一個 JSON 物件（唔係文字或陣列）。");
  }
  const raw = value as Record<string, unknown>;
  if (raw.schemaVersion !== 1) throw new Error("只接受 schemaVersion: 1 嘅行程檔。");
  const id = asString(raw.id).trim();
  const title = asString(raw.title).trim();
  if (!id) throw new Error("缺少 id（行程唯一編號，例如 osaka-2026）。JSON 頂層要有 \"id\" 字串。 / Missing id: top-level string id required.");
  if (!title) throw new Error("缺少 title（行程標題）。JSON 頂層要有 \"title\" 字串。 / Missing title.");
  const navRaw = Array.isArray(raw.nav) ? raw.nav : [];
  const guidesRaw = Array.isArray(raw.guides) ? raw.guides : [];
  const daysRaw = Array.isArray(raw.days) ? raw.days : [];
  const rationalesRaw = Array.isArray(raw.rationales) ? raw.rationales : [];
  const transportRaw =
    raw.transport && typeof raw.transport === "object"
      ? (raw.transport as Record<string, unknown>)
      : {};
  const blocksRaw = Array.isArray(transportRaw.blocks) ? transportRaw.blocks : [];
  const trip: TripBook = {
    schemaVersion: 1,
    id: id.slice(0, 80),
    locale: asString(raw.locale, "zh-Hant"),
    title,
    subtitle: asString(raw.subtitle),
    tagline: asString(raw.tagline),
    nav: navRaw
      .map((item) => {
        const nav = (item || {}) as Record<string, unknown>;
        return { id: asString(nav.id).trim(), label: asString(nav.label).trim() };
      })
      .filter((item) => item.id && item.label),
    overviewHtml: sanitizeHtml(asString(raw.overviewHtml)),
    rationales: rationalesRaw.map((item) => {
      const rationale = (item || {}) as Record<string, unknown>;
      const html = sanitizeHtml(asString(rationale.html));
      const shaped = shapeRationale(html);
      const given = Array.isArray(rationale.points) ? rationale.points : [];
      const points = given
        .map((point) => {
          const row = (point || {}) as Record<string, unknown>;
          return { label: asString(row.label).trim(), text: asString(row.text).trim() };
        })
        .filter((point) => point.text);
      return {
        city: asString(rationale.city),
        title: asString(rationale.title).trim() || shaped.title,
        summary: asString(rationale.summary).trim() || shaped.summary,
        points: points.length ? points : shaped.points,
        html,
      };
    }),
    days: daysRaw.map(parseDay),
    transport: {
      introHtml: sanitizeHtml(asString(transportRaw.introHtml)),
      blocks: blocksRaw.map((item) => {
        const block = (item || {}) as Record<string, unknown>;
        return { heading: asString(block.heading), html: sanitizeHtml(asString(block.html)) };
      }),
    },
    guides: guidesRaw
      .map((item) => {
        const guide = (item || {}) as Record<string, unknown>;
        return {
          id: asString(guide.id).trim(),
          label: asString(guide.label).trim(),
          html: sanitizeHtml(asString(guide.html)),
          places: parseFoodPlaces(guide.places),
        };
      })
      .filter((guide) => guide.id && guide.label),
    footer: asString(raw.footer),
  };
  const startDate = asString(raw.startDate).trim();
  if (startDate && tripStart({ startDate })) trip.startDate = startDate;
  const cityNames: Record<string, string> = {};
  if (raw.cityNames && typeof raw.cityNames === "object" && !Array.isArray(raw.cityNames)) {
    for (const [code, name] of Object.entries(raw.cityNames as Record<string, unknown>)) {
      const label = asString(name).trim().slice(0, 40);
      if (code.trim() && label) cityNames[code.trim().toLowerCase().replace(/\s+/g, "")] = label;
    }
  }
  daysRaw.forEach((item) => {
    const row = (item || {}) as Record<string, unknown>;
    const code = asString(row.city).trim().toLowerCase().replace(/\s+/g, "");
    const label = asString(row.cityName).trim().slice(0, 40);
    if (code && label && !cityNames[code]) cityNames[code] = label;
  });
  if (Object.keys(cityNames).length) trip.cityNames = cityNames;
  const anchors = parseAnchors(raw.anchors);
  if (anchors.length) trip.anchors = anchors;
  const budget = parseBudget(raw.budget);
  if (budget) trip.budget = budget;
  trip.days = attachRides(trip.days, trip.transport.blocks);
  const hasBody =
    trip.overviewHtml ||
    trip.days.length > 0 ||
    trip.guides.length > 0 ||
    trip.transport.blocks.length > 0;
  if (!hasBody) throw new Error("行程檔冇內容（要有概覽、日程、指南或交通其中一樣）。");
  return trip;
}

export function parseTripFile(text: string): TripBook[] {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("這不是有效的 JSON 檔");
  }
  const list = Array.isArray(data) ? data : [data];
  if (list.length === 0) throw new Error("檔案是空的");
  return list.map(parseTripBook);
}

export function loadTrips(): TripBook[] {
  try {
    const raw = localStorage.getItem(TRIPS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.flatMap((item) => {
      try {
        return [parseTripBook(item)];
      } catch {
        return [];
      }
    });
  } catch {
    return [];
  }
}

const VISITS_KEY = "tripvisits.v1";

export type VisitMap = Record<string, Record<string, string>>;

export function visitKey(dayId: string, index: number): string {
  return `${dayId}:${index}`;
}

/** Check-in key for a meal entry (distinct from spot keys, so existing
 *  spot check-ins are preserved). */
export function mealVisitKey(dayId: string, index: number): string {
  return `${dayId}:meal-${index}`;
}

/** Check-in key for a hotel entry (distinct from spot/meal keys). */
export function hotelVisitKey(dayId: string, index: number): string {
  return `${dayId}:hotel-${index}`;
}

function readVisitMap(): VisitMap {
  try {
    const raw = localStorage.getItem(VISITS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as VisitMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function loadVisits(tripId: string): Record<string, string> {
  return readVisitMap()[tripId] || {};
}

export function writeVisit(tripId: string, key: string, at: string): void {
  const all = readVisitMap();
  const current = { ...(all[tripId] || {}) };
  if (at) current[key] = at;
  else delete current[key];
  all[tripId] = current;
  localStorage.setItem(VISITS_KEY, JSON.stringify(all));
  touchLocalEdit();
}

export function exportVisits(): VisitMap {
  return readVisitMap();
}

export function replaceVisits(visits: VisitMap): void {
  localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
}

export type ExtraStop = {
  id: string;
  dayId: string;
  name: string;
  address: string;
  lat: number;
  lng: number;
  at: string;
};

export type ExtraMap = Record<string, ExtraStop[]>;

const EXTRAS_KEY = "tripextras.v1";

function asStop(value: unknown): ExtraStop | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const name = asString(raw.name).trim();
  const dayId = asString(raw.dayId).trim();
  const lat = Number(raw.lat);
  const lng = Number(raw.lng);
  if (!name || !dayId || !Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  return {
    id: asString(raw.id).trim() || `extra-${Date.now().toString(36)}`,
    dayId,
    name: name.slice(0, 80),
    address: asString(raw.address).trim().slice(0, 160),
    lat,
    lng,
    at: asString(raw.at) || new Date().toISOString(),
  };
}

function readExtraMap(): ExtraMap {
  try {
    const raw = localStorage.getItem(EXTRAS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    const map: ExtraMap = {};
    for (const [tripId, rows] of Object.entries(parsed)) {
      if (!Array.isArray(rows)) continue;
      map[tripId] = rows.flatMap((row) => {
        const stop = asStop(row);
        return stop ? [stop] : [];
      });
    }
    return map;
  } catch {
    return {};
  }
}

export function loadExtras(tripId: string): ExtraStop[] {
  return readExtraMap()[tripId] || [];
}

export function addExtra(tripId: string, stop: Omit<ExtraStop, "id" | "at">): ExtraStop {
  const all = readExtraMap();
  const next: ExtraStop = { ...stop, id: `extra-${Date.now().toString(36)}`, at: new Date().toISOString() };
  all[tripId] = [...(all[tripId] || []), next];
  localStorage.setItem(EXTRAS_KEY, JSON.stringify(all));
  touchLocalEdit();
  return next;
}

export function removeExtra(tripId: string, id: string): void {
  const all = readExtraMap();
  all[tripId] = (all[tripId] || []).filter((stop) => stop.id !== id);
  localStorage.setItem(EXTRAS_KEY, JSON.stringify(all));
  touchLocalEdit();
}

export function exportExtras(): ExtraMap {
  return readExtraMap();
}

export function replaceExtras(extras: ExtraMap): void {
  localStorage.setItem(EXTRAS_KEY, JSON.stringify(extras));
}

export type WishKind = "sight" | "meal" | "souvenir";

export type WishPlace = {
  id: string;
  dayId: string;
  kind: WishKind;
  name: string;
  note: string;
};

export type WishMap = Record<string, WishPlace[]>;

const WISHES_KEY = "tripwishes.v1";

function asWish(value: unknown): WishPlace | null {
  if (!value || typeof value !== "object") return null;
  const raw = value as Record<string, unknown>;
  const name = asString(raw.name).trim();
  const dayId = asString(raw.dayId).trim();
  const kind = asString(raw.kind);
  if (!name || !dayId || (kind !== "sight" && kind !== "meal" && kind !== "souvenir")) return null;
  return {
    id: asString(raw.id).trim() || `wish-${Date.now().toString(36)}`,
    dayId,
    kind,
    name: name.slice(0, 80),
    note: asString(raw.note).trim().slice(0, 160),
  };
}

function readWishMap(): WishMap {
  try {
    const raw = localStorage.getItem(WISHES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== "object") return {};
    const map: WishMap = {};
    for (const [tripId, rows] of Object.entries(parsed)) {
      if (!Array.isArray(rows)) continue;
      map[tripId] = rows.flatMap((row) => {
        const wish = asWish(row);
        return wish ? [wish] : [];
      });
    }
    return map;
  } catch {
    return {};
  }
}

export function loadWishes(tripId: string): WishPlace[] {
  return readWishMap()[tripId] || [];
}

export function addWish(tripId: string, wish: Omit<WishPlace, "id">): WishPlace {
  const all = readWishMap();
  const next: WishPlace = { ...wish, id: `wish-${Date.now().toString(36)}`, name: wish.name.trim().slice(0, 80), note: wish.note.trim().slice(0, 160) };
  all[tripId] = [...(all[tripId] || []), next];
  localStorage.setItem(WISHES_KEY, JSON.stringify(all));
  touchLocalEdit();
  return next;
}

export function removeWish(tripId: string, id: string): void {
  const all = readWishMap();
  all[tripId] = (all[tripId] || []).filter((wish) => wish.id !== id);
  localStorage.setItem(WISHES_KEY, JSON.stringify(all));
  touchLocalEdit();
}

export function exportWishes(): WishMap {
  return readWishMap();
}

export function replaceWishes(wishes: WishMap): void {
  localStorage.setItem(WISHES_KEY, JSON.stringify(wishes));
}

export type CheckMap = Record<string, Record<string, boolean>>;

const CHECKS_KEY = "tripchecks.v1";

function readCheckMap(): CheckMap {
  try {
    const raw = localStorage.getItem(CHECKS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as CheckMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function loadChecks(tripId: string): Record<string, boolean> {
  return readCheckMap()[tripId] || {};
}

export function writeCheck(tripId: string, key: string, on: boolean): void {
  const all = readCheckMap();
  const current = { ...(all[tripId] || {}) };
  if (on) current[key] = true;
  else delete current[key];
  all[tripId] = current;
  localStorage.setItem(CHECKS_KEY, JSON.stringify(all));
  touchLocalEdit();
}

export function exportChecks(): CheckMap {
  return readCheckMap();
}

export function replaceChecks(checks: CheckMap): void {
  localStorage.setItem(CHECKS_KEY, JSON.stringify(checks));
}

export function touchLocalEdit(iso = new Date().toISOString()): void {
  try {
    localStorage.setItem(EDIT_KEY, iso);
  } catch {
    /* ignore */
  }
}

export function localEditedAt(): string {
  try {
    return localStorage.getItem(EDIT_KEY) ?? "";
  } catch {
    return "";
  }
}

export function saveTrips(trips: TripBook[], opts?: { silent?: boolean }): void {
  localStorage.setItem(TRIPS_KEY, JSON.stringify(trips));
  if (!opts?.silent) touchLocalEdit();
}

export function upsertTrips(current: TripBook[], incoming: TripBook[]): {
  trips: TripBook[];
  added: number;
  updated: number;
} {
  const trips = [...current];
  let added = 0;
  let updated = 0;
  for (const trip of incoming) {
    const index = trips.findIndex((item) => item.id === trip.id);
    if (index >= 0) {
      trips[index] = trip;
      updated += 1;
    } else {
      trips.unshift(trip);
      added += 1;
    }
  }
  saveTrips(trips);
  return { trips, added, updated };
}

export function deleteTrip(current: TripBook[], id: string): TripBook[] {
  const trips = current.filter((trip) => trip.id !== id);
  saveTrips(trips);
  const notes = loadAllNotes();
  if (notes[id]) {
    delete notes[id];
    localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  }
  const checks = readCheckMap();
  if (checks[id]) {
    delete checks[id];
    localStorage.setItem(CHECKS_KEY, JSON.stringify(checks));
  }
  const visits = readVisitMap();
  if (visits[id]) {
    delete visits[id];
    localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
  }
  const extras = readExtraMap();
  if (extras[id]) {
    delete extras[id];
    localStorage.setItem(EXTRAS_KEY, JSON.stringify(extras));
  }
  const wishes = readWishMap();
  if (wishes[id]) {
    delete wishes[id];
    localStorage.setItem(WISHES_KEY, JSON.stringify(wishes));
  }
  return trips;
}

/** Everything deleteTrip removes for one trip, so a delete can be undone. */
export type TripSnapshot = {
  trip: TripBook;
  index: number;
  notes?: Record<string, string>;
  checks?: Record<string, boolean>;
  visits?: Record<string, string>;
  extras?: ExtraStop[];
  wishes?: WishPlace[];
};

export function snapshotTrip(current: TripBook[], id: string): TripSnapshot | null {
  const index = current.findIndex((trip) => trip.id === id);
  if (index < 0) return null;
  return {
    trip: current[index],
    index,
    notes: loadAllNotes()[id],
    checks: readCheckMap()[id],
    visits: readVisitMap()[id],
    extras: readExtraMap()[id],
    wishes: readWishMap()[id],
  };
}

export function restoreTrip(current: TripBook[], snap: TripSnapshot): TripBook[] {
  const trips = current.filter((trip) => trip.id !== snap.trip.id);
  trips.splice(Math.min(snap.index, trips.length), 0, snap.trip);
  saveTrips(trips);
  const put = (key: string, map: Record<string, unknown>, value: unknown) => {
    if (value === undefined) return;
    map[snap.trip.id] = value;
    localStorage.setItem(key, JSON.stringify(map));
  };
  put(NOTES_KEY, loadAllNotes(), snap.notes);
  put(CHECKS_KEY, readCheckMap(), snap.checks);
  put(VISITS_KEY, readVisitMap(), snap.visits);
  put(EXTRAS_KEY, readExtraMap(), snap.extras);
  put(WISHES_KEY, readWishMap(), snap.wishes);
  return trips;
}

/** Library order: ongoing first, then upcoming by countdown, then undated,
 *  then finished. Stable within each group. */
export function sortTrips(trips: TripBook[], now = new Date()): TripBook[] {
  const rank = (trip: TripBook): [number, number] => {
    const timing = tripTiming(trip, now);
    if (timing?.kind === "now") return [0, 0];
    if (timing?.kind === "soon") return [1, timing.days];
    if (!timing) return [2, 0];
    return [3, 0];
  };
  return trips
    .map((trip, order) => ({ trip, order, key: rank(trip) }))
    .sort((a, b) => a.key[0] - b.key[0] || a.key[1] - b.key[1] || a.order - b.order)
    .map((item) => item.trip);
}

function loadAllNotes(): NoteMap {
  try {
    const raw = localStorage.getItem(NOTES_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as NoteMap;
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function exportNotes(): NoteMap {
  return loadAllNotes();
}

export function replaceLibrary(
  trips: TripBook[],
  notes: NoteMap,
  editedAt: string,
  checks?: CheckMap,
  visits?: VisitMap,
  extras?: ExtraMap,
  wishes?: WishMap,
): void {
  saveTrips(trips, { silent: true });
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  if (checks) replaceChecks(checks);
  if (visits) replaceVisits(visits);
  if (extras) replaceExtras(extras);
  if (wishes) replaceWishes(wishes);
  touchLocalEdit(editedAt);
}

export function loadNote(tripId: string, dayId: string): string {
  return loadAllNotes()[tripId]?.[dayId] || "";
}

export function saveNote(tripId: string, dayId: string, value: string): void {
  const notes = loadAllNotes();
  notes[tripId] = { ...(notes[tripId] || {}), [dayId]: value };
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  touchLocalEdit();
}

export type TripUi = { openId: string; tab: string; dayId: string };

export function loadUi(): TripUi {
  try {
    const raw = localStorage.getItem(UI_KEY);
    if (!raw) return { openId: "", tab: "", dayId: "" };
    const parsed = JSON.parse(raw) as TripUi;
    return {
      openId: asString(parsed.openId),
      tab: asString(parsed.tab),
      dayId: asString(parsed.dayId),
    };
  } catch {
    return { openId: "", tab: "", dayId: "" };
  }
}

export function saveUi(ui: TripUi): void {
  localStorage.setItem(UI_KEY, JSON.stringify(ui));
}

export function tabsFor(trip: TripBook): { id: string; label: string }[] {
  const available = new Set<string>();
  if (trip.overviewHtml) available.add("overview");
  if (trip.days.length) available.add("days");
  if (trip.transport.introHtml || trip.transport.blocks.length) available.add("transport");
  for (const guide of trip.guides) available.add(guide.id);
  const labels = new Map<string, string>();
  for (const item of trip.nav) labels.set(item.id, item.label);
  for (const guide of trip.guides) labels.set(guide.id, guide.label);
  if (!labels.has("overview")) labels.set("overview", "總覽");
  if (!labels.has("days")) labels.set("days", "每日行程");
  if (!labels.has("transport")) labels.set("transport", "交通");
  const order = trip.nav.length
    ? trip.nav.map((item) => item.id)
    : ["overview", "days", "transport", ...trip.guides.map((guide) => guide.id)];
  const seen = new Set<string>();
  const tabs: { id: string; label: string }[] = [];
  for (const id of [...order, ...available]) {
    if (!available.has(id) || seen.has(id)) continue;
    seen.add(id);
    tabs.push({ id, label: labels.get(id) || id });
  }
  return tabs;
}

export function absorbSaved(text: string): void {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return;
  }
  const list = Array.isArray(data) ? data : [data];
  const notes = loadAllNotes();
  const checks = readCheckMap();
  const visits = readVisitMap();
  const extras = readExtraMap();
  const wishes = readWishMap();
  let changed = false;
  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const raw = item as Record<string, unknown>;
    const id = asString(raw.id).trim();
    const saved = raw.saved;
    if (!id || !saved || typeof saved !== "object") continue;
    const bag = saved as Record<string, unknown>;
    if (bag.notes && typeof bag.notes === "object") {
      notes[id] = bag.notes as Record<string, string>;
      changed = true;
    }
    if (bag.checks && typeof bag.checks === "object") {
      checks[id] = bag.checks as Record<string, boolean>;
      changed = true;
    }
    if (bag.visits && typeof bag.visits === "object") {
      visits[id] = bag.visits as Record<string, string>;
      changed = true;
    }
    if (Array.isArray(bag.extras)) {
      extras[id] = bag.extras.flatMap((row) => {
        const stop = asStop(row);
        return stop ? [stop] : [];
      });
      changed = true;
    }
    if (Array.isArray(bag.wishes)) {
      wishes[id] = bag.wishes.flatMap((row) => {
        const wish = asWish(row);
        return wish ? [wish] : [];
      });
      changed = true;
    }
  }
  if (!changed) return;
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes));
  localStorage.setItem(CHECKS_KEY, JSON.stringify(checks));
  localStorage.setItem(VISITS_KEY, JSON.stringify(visits));
  localStorage.setItem(EXTRAS_KEY, JSON.stringify(extras));
  localStorage.setItem(WISHES_KEY, JSON.stringify(wishes));
  touchLocalEdit();
}

export async function downloadTrip(trip: TripBook): Promise<void> {
  const file = {
    ...trip,
    saved: {
      notes: loadAllNotes()[trip.id] || {},
      checks: readCheckMap()[trip.id] || {},
      visits: readVisitMap()[trip.id] || {},
      extras: readExtraMap()[trip.id] || [],
      wishes: loadWishes(trip.id),
    },
  };
  const blob = new Blob([JSON.stringify(file, null, 2)], { type: "application/json" });
  const named = new File([blob], `${trip.id}.json`, { type: "application/json" });
  if (typeof navigator !== "undefined" && navigator.canShare?.({ files: [named] })) {
    await navigator.share({ files: [named], title: trip.title });
    return;
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = named.name;
  link.click();
  URL.revokeObjectURL(url);
}

/** One row of a day's route as the day screen renders it: a ride leg, or a
 *  timeline entry (sight / meal / hotel) with its timeline position number.
 *  The map derives its pins from this same list, so the map and the daily
 *  route can never drift apart. */
export type PlanItem =
  | { kind: "ride"; ride: Ride }
  | { kind: "spot"; index: number; num: number }
  | { kind: "meal"; index: number; num: number }
  | { kind: "hotel"; index: number; num: number };

export function planItems(day: TripDay): PlanItem[] {
  if (day.timeline.length) {
    // Unified timeline: entries render in timeline order; each entry's paired
    // ride goes immediately before it. Transit (unpaired) rides slot in by
    // rides[] order: before the next paired ride after them, or at the end
    // (so return-to-hotel legs render last, after rideless entries).
    const byId = new Map<string, DayEntry>();
    day.spots.forEach((spot, index) => byId.set(spot.id, { kind: "spot", index }));
    day.meals.forEach((meal, index) => byId.set(meal.id, { kind: "meal", index }));
    day.hotels.forEach((hotel, index) => byId.set(hotel.id, { kind: "hotel", index }));
    const rideFor = new Map<string, Ride>();
    for (const ride of day.rides) {
      if (ride.entry && byId.has(ride.entry) && !rideFor.has(ride.entry)) rideFor.set(ride.entry, ride);
    }
    const paired = new Set(rideFor.values());
    const items: PlanItem[] = [];
    const emitted = new Set<Ride>();
    const emitRide = (ride: Ride) => {
      if (emitted.has(ride)) return;
      emitted.add(ride);
      items.push({ kind: "ride", ride });
    };
    let cursor = 0;
    day.timeline.forEach((entryId, position) => {
      const entry = byId.get(entryId);
      if (!entry) return;
      const ride = rideFor.get(entryId);
      if (ride) {
        const stopAt = day.rides.indexOf(ride);
        for (let i = cursor; i < stopAt; i++) {
          const transit = day.rides[i];
          if (transit && !paired.has(transit)) emitRide(transit);
        }
        cursor = Math.max(cursor, stopAt + 1);
        emitRide(ride);
      }
      if (entry.kind === "spot") items.push({ kind: "spot", index: entry.index, num: position + 1 });
      else if (entry.kind === "meal") items.push({ kind: "meal", index: entry.index, num: position + 1 });
      else items.push({ kind: "hotel", index: entry.index, num: position + 1 });
    });
    // Leftovers: trailing transit rides plus any paired ride whose entry
    // never appeared, in rides[] order. Nothing is dropped.
    for (const ride of day.rides) emitRide(ride);
    return items;
  }
  // Legacy days (no timeline): rides in order + the ride's spot, unplaced spots appended.
  const items: PlanItem[] = [];
  const placed = new Set<number>();
  for (const ride of day.rides) {
    items.push({ kind: "ride", ride });
    if (ride.spot) {
      const index = day.spots.findIndex(
        (spot, spotIndex) => !placed.has(spotIndex) && spot.name === ride.spot,
      );
      if (index >= 0) {
        placed.add(index);
        items.push({ kind: "spot", index, num: index + 1 });
      }
    }
  }
  day.spots.forEach((_, index) => {
    if (!placed.has(index)) items.push({ kind: "spot", index, num: index + 1 });
  });
  return items;
}

/** One mappable timeline entry for the map view. `query` is null when the
 *  entry has no locatable place (generic / undecided / backup entries) —
 *  the map still lists it, in timeline order, without a pin. No
 *  coordinates are ever invented: an entry only gets a pin when the
 *  geocoder resolves its real address/name. `bias` is the city centre
 *  the geocoder is biased toward — the entry's own city on transfer
 *  days, so a Florence entry on a Milan-start day is not rejected. */
export type MapEntryTarget = {
  entry: DayEntry;
  num: number;
  kind: "spot" | "meal" | "hotel";
  name: string;
  query: string | null;
  /** Further queries to try when the primary one yields no believable
   *  result, in order: the place name, then the bare town (町/新地).
   *  Different entries resolve best by different queries (a temple by
   *  name, a mall shop by building address), so the map tries each
   *  rather than pinning a wrong first guess. */
  fallbackQueries: string[];
  bias: { lat: number; lng: number } | null;
};

export function mapEntryTargets(day: TripDay): MapEntryTarget[] {
  return planItems(day).flatMap((item): MapEntryTarget[] => {
    if (item.kind === "ride") return [];
    const record =
      item.kind === "spot" ? day.spots[item.index] : item.kind === "meal" ? day.meals[item.index] : day.hotels[item.index];
    if (!record) return [];
    // Meals are addressed by restaurant (`place`); sights/hotels by name.
    // Prefer a street address when one is recorded.
    const base =
      item.kind === "meal" ? record.address || (record as TripMeal).place || record.name : record.address || record.name;
    const name = item.kind === "meal" ? (record as TripMeal).place || record.name : record.name;
    const cityKey = cityKeyFor(base, day.city);
    if (!canMap(base)) {
      return [{ entry: { kind: item.kind, index: item.index }, num: item.num, kind: item.kind, name, query: null, fallbackQueries: [], bias: cityCenter(cityKey) }];
    }
    // Primary: the recorded street address when one exists (mall shops
    // resolve by building); fallbacks: the place name (temples, castles,
    // hotels resolve by name), then the bare town (Photon chokes on
    // some Japanese house numbers and full prefixed addresses).
    const addressQuery = record.address ? mapQuery(record.address, cityKey) : null;
    const nameQuery = mapQuery(name, cityKey);
    const town = record.address ? townOfAddress(record.address) : null;
    const townQuery = town ? mapQuery(town, cityKey) : null;
    const queries = [...new Set([addressQuery, nameQuery, townQuery].filter((q): q is string => Boolean(q)))];
    return [
      {
        entry: { kind: item.kind, index: item.index },
        num: item.num,
        kind: item.kind,
        name,
        query: queries[0] ?? null,
        fallbackQueries: queries.slice(1),
        bias: cityCenter(cityKey),
      },
    ];
  });
}


/** Geocode queries + city bias for one timeline entry (mapsUrl coords handled by caller). */
export function entryGeocodeQueries(day: TripDay, entryId: string): {
  queries: string[];
  bias: { lat: number; lng: number } | null;
  mapsUrl: string;
  name: string;
} {
  const at = findDayEntry(day, entryId);
  if (!at) return { queries: [], bias: cityCenter(day.city), mapsUrl: "", name: "" };
  const record =
    at.kind === "spot" ? day.spots[at.index] : at.kind === "meal" ? day.meals[at.index] : day.hotels[at.index];
  if (!record) return { queries: [], bias: cityCenter(day.city), mapsUrl: "", name: "" };
  const mapsUrl = (record as { mapsUrl?: string }).mapsUrl || "";
  const base =
    at.kind === "meal"
      ? record.address || (record as TripMeal).place || record.name
      : record.address || record.name;
  const name = at.kind === "meal" ? (record as TripMeal).place || record.name : record.name;
  const cityKey = cityKeyFor(base, day.city);
  const bias = cityCenter(cityKey);
  if (!canMap(base) && !mapsUrl) return { queries: [], bias, mapsUrl, name };
  const addressQuery = record.address ? mapQuery(record.address, cityKey) : null;
  const nameQuery = canMap(name) ? mapQuery(name, cityKey) : null;
  const town = record.address ? townOfAddress(record.address) : null;
  const townQuery = town ? mapQuery(town, cityKey) : null;
  const queries = [...new Set([addressQuery, nameQuery, townQuery].filter((q): q is string => Boolean(q)))];
  return { queries, bias, mapsUrl, name };
}

export type NextStop = {
  entry: DayEntry;
  num: number;
  key: string;
  /** Ride leading into this stop, when the plan has one. */
  ride: Ride | null;
  done: number;
  total: number;
};

/** First not-yet-checked-in stop of the day, in plan order (spots, meals and
 *  hotels). `next` is null when every stop is checked in (or there are none). */
export function nextStop(day: TripDay, visits: Record<string, string>): { next: NextStop | null; done: number; total: number } {
  const items = planItems(day);
  let ride: Ride | null = null;
  let done = 0;
  let total = 0;
  let next: NextStop | null = null;
  for (const item of items) {
    if (item.kind === "ride") {
      ride = item.ride;
      continue;
    }
    const key =
      item.kind === "spot"
        ? visitKey(day.id, item.index)
        : item.kind === "meal"
          ? mealVisitKey(day.id, item.index)
          : hotelVisitKey(day.id, item.index);
    total += 1;
    if (visits[key]) done += 1;
    else if (!next) next = { entry: { kind: item.kind, index: item.index }, num: item.num, key, ride, done: 0, total: 0 };
    ride = null;
  }
  if (next) {
    next.done = done;
    next.total = total;
  }
  return { next, done, total };
}

/* ------------------------------------------------------------------ */
/* In-app day planning: add places, reorder, dwell time, remove.       */
/* All helpers are pure: they return a new TripBook and never touch    */
/* storage. The caller persists with saveTrips.                        */
/* ------------------------------------------------------------------ */

export type PlaceKind = "sight" | "meal";

export type NewDayPlace = {
  kind: PlaceKind;
  name: string;
  address?: string;
  note?: string;
  dwellMin?: number | null;
  mapsUrl?: string;
  /** Meals only: 早餐 / 午餐 / 下午茶 / 晚餐. */
  slot?: string;
  /** Short tag, e.g. 手信. */
  badge?: string;
};

export type PlanEntry = {
  id: string;
  kind: "spot" | "meal" | "hotel";
  index: number;
  name: string;
  address: string;
  note: string;
  dwellMin: number;
  mapsUrl: string;
};

function escapeText(value: string): string {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function plainText(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();
}

/** Timeline order for a day. Legacy days (no timeline) get one built from
 *  the order the day screen already shows: route-ordered sights, then
 *  meals, then hotels. */
export function dayOrder(day: TripDay): string[] {
  if (day.timeline.length) return [...day.timeline];
  const ids: string[] = [];
  for (const item of planItems(day)) {
    if (item.kind === "spot") {
      const spot = day.spots[item.index];
      if (spot && !ids.includes(spot.id)) ids.push(spot.id);
    }
  }
  for (const entry of [...day.spots, ...day.meals, ...day.hotels]) {
    if (!ids.includes(entry.id)) ids.push(entry.id);
  }
  return ids;
}

/** Give a legacy day a real timeline, pairing name-only rides to entry ids
 *  so the route still interleaves rides correctly. */
function withTimeline(day: TripDay): TripDay {
  if (day.timeline.length) return day;
  const timeline = dayOrder(day);
  if (!timeline.length) return day;
  const byName = new Map<string, string>();
  for (const entry of [...day.spots, ...day.meals, ...day.hotels]) if (!byName.has(entry.name)) byName.set(entry.name, entry.id);
  return {
    ...day,
    timeline,
    rides: day.rides.map((ride) => (ride.entry || !ride.spot || !byName.has(ride.spot) ? ride : { ...ride, entry: byName.get(ride.spot) || "" })),
  };
}

function mapDay(trip: TripBook, dayId: string, fn: (day: TripDay) => TripDay): TripBook {
  let hit = false;
  const days = trip.days.map((day) => {
    if (day.id !== dayId) return day;
    hit = true;
    return fn(day);
  });
  return hit ? { ...trip, days } : trip;
}

function newEntryId(day: TripDay, kind: PlaceKind): string {
  const taken = new Set([...day.spots, ...day.meals, ...day.hotels].map((entry) => entry.id));
  const base = `${day.id}-${kind === "meal" ? "meal" : "sight"}-p${Date.now().toString(36)}`;
  let id = base;
  let n = 1;
  while (taken.has(id)) id = `${base}-${n++}`;
  return id;
}

/** Append a sight or meal to a day and its timeline. Returns the new trip and
 *  the new entry id ("" when nothing was added). */
export function addDayPlace(trip: TripBook, dayId: string, place: NewDayPlace): { trip: TripBook; id: string } {
  const name = place.name.trim().slice(0, 80);
  if (!name) return { trip, id: "" };
  let id = "";
  const next = mapDay(trip, dayId, (raw) => {
    const day = withTimeline(raw);
    id = newEntryId(day, place.kind);
    const note = (place.note || "").trim().slice(0, 300);
    const address = (place.address || "").trim().slice(0, 200);
    const dwell = clampDwell(place.dwellMin);
    const maps = safeMapsUrl(place.mapsUrl);
    const common = {
      name,
      badge: (place.badge || "").trim().slice(0, 8),
      tone: "ok",
      hours: "",
      address,
      price: "",
      image: "",
      refLink: "",
      refLabel: "",
      ...(dwell ? { dwellMin: dwell } : {}),
      ...(maps ? { mapsUrl: maps } : {}),
    };
    if (place.kind === "meal") {
      const meal: TripMeal = { id, slot: (place.slot || "").trim(), place: name, note, ...common, html: "" };
      return { ...day, meals: [...day.meals, meal], timeline: [...day.timeline, id] };
    }
    const spot: TripSpot = { id, ...common, html: note ? `<p>${escapeText(note)}</p>` : "" };
    return { ...day, spots: [...day.spots, spot], timeline: [...day.timeline, id] };
  });
  return { trip: next, id };
}

/** Rewrite a day's order. Unknown/duplicate ids are dropped; entries the
 *  caller left out keep their relative order at the end. */
export function reorderDayTimeline(trip: TripBook, dayId: string, orderedIds: string[]): TripBook {
  return mapDay(trip, dayId, (raw) => {
    const day = withTimeline(raw);
    const known = new Set(day.timeline);
    const out: string[] = [];
    for (const id of orderedIds) if (known.has(id) && !out.includes(id)) out.push(id);
    for (const id of day.timeline) if (!out.includes(id)) out.push(id);
    return syncRideEndpoints({ ...day, timeline: out });
  });
}

/** Move one entry up (-1) or down (+1) in the day's order. */
export function moveDayEntry(trip: TripBook, dayId: string, entryId: string, delta: number): TripBook {
  const day = trip.days.find((item) => item.id === dayId);
  if (!day) return trip;
  const order = dayOrder(day);
  const from = order.indexOf(entryId);
  const to = from + delta;
  if (from < 0 || to < 0 || to >= order.length) return trip;
  order.splice(from, 1);
  order.splice(to, 0, entryId);
  return reorderDayTimeline(trip, dayId, order);
}

/** Set (or clear with null / 0) the planned minutes for a sight, meal or hotel. */
export function setEntryDwell(trip: TripBook, dayId: string, entryId: string, dwellMin: number | null): TripBook {
  const dwell = clampDwell(dwellMin);
  const apply = <T extends TripSpot | TripMeal>(entry: T): T => {
    if (entry.id !== entryId) return entry;
    const copy = { ...entry };
    if (dwell) copy.dwellMin = dwell;
    else delete copy.dwellMin;
    return copy;
  };
  return mapDay(trip, dayId, (day) => ({
    ...day,
    spots: day.spots.map(apply),
    meals: day.meals.map(apply),
    hotels: day.hotels.map(apply),
  }));
}

/** A sight, meal, hotel (by id) or a ride (by index in day.rides). */
export type BookingTarget = { entryId: string } | { rideIndex: number };

/** Set booked/needed on a place, meal, stay, or ride. Creates the field if omitted. */
export function setBookingStatus(
  trip: TripBook,
  dayId: string,
  target: BookingTarget,
  status: BookingStatus,
): TripBook {
  let changed = false;
  const next = mapDay(trip, dayId, (day) => {
    if ("rideIndex" in target) {
      const ride = day.rides[target.rideIndex];
      if (!ride || ride.bookingStatus === status) return day;
      changed = true;
      return {
        ...day,
        rides: day.rides.map((item, index) => (index === target.rideIndex ? { ...item, bookingStatus: status } : item)),
      };
    }
    const apply = <T extends TripSpot | TripMeal>(entry: T): T => {
      if (entry.id !== target.entryId) return entry;
      if (entry.bookingStatus === status) return entry;
      return { ...entry, bookingStatus: status };
    };
    const hit =
      day.spots.find((item) => item.id === target.entryId) ||
      day.meals.find((item) => item.id === target.entryId) ||
      day.hotels.find((item) => item.id === target.entryId);
    if (!hit || hit.bookingStatus === status) return day;
    changed = true;
    return {
      ...day,
      spots: day.spots.map(apply),
      meals: day.meals.map(apply),
      hotels: day.hotels.map(apply),
    };
  });
  return changed ? next : trip;
}

/** Flip booked ↔ needed. No-op when the item has no status to show a chip for. */
export function toggleBookingStatus(
  trip: TripBook,
  dayId: string,
  target: BookingTarget,
  current?: BookingStatus,
): TripBook {
  if (current !== "booked" && current !== "needed") return trip;
  return setBookingStatus(trip, dayId, target, current === "booked" ? "needed" : "booked");
}

/** Where an entry lives on a day (array + index), or null. */
export function findDayEntry(day: TripDay, entryId: string): DayEntry | null {
  const spot = day.spots.findIndex((item) => item.id === entryId);
  if (spot >= 0) return { kind: "spot", index: spot };
  const meal = day.meals.findIndex((item) => item.id === entryId);
  if (meal >= 0) return { kind: "meal", index: meal };
  const hotel = day.hotels.findIndex((item) => item.id === entryId);
  if (hotel >= 0) return { kind: "hotel", index: hotel };
  return null;
}

/** Remove a sight / meal / hotel from a day, its timeline, and the ride that
 *  led to it. */
export function removeDayEntry(trip: TripBook, dayId: string, entryId: string): TripBook {
  return mapDay(trip, dayId, (raw) => {
    if (!findDayEntry(raw, entryId)) return raw;
    const day = withTimeline(raw);
    return syncRideEndpoints({
      ...day,
      spots: day.spots.filter((item) => item.id !== entryId),
      meals: day.meals.filter((item) => item.id !== entryId),
      hotels: day.hotels.filter((item) => item.id !== entryId),
      timeline: day.timeline.filter((id) => id !== entryId),
      rides: day.rides.filter((ride) => ride.entry !== entryId),
    });
  });
}

/** Check-ins are keyed by array index; after removing entry `index` of
 *  `kind`, shift later keys of that kind down so they stay on the right stop. */
export function shiftVisitsOnRemove(visits: Record<string, string>, dayId: string, removed: DayEntry): Record<string, string> {
  const keyOf = (index: number) =>
    removed.kind === "spot" ? visitKey(dayId, index) : removed.kind === "meal" ? mealVisitKey(dayId, index) : hotelVisitKey(dayId, index);
  const out: Record<string, string> = {};
  const shifted = new Map<string, string>();
  for (const [key, value] of Object.entries(visits)) {
    let handled = false;
    for (let index = removed.index; index < 500; index++) {
      if (key !== keyOf(index)) continue;
      handled = true;
      if (index > removed.index) shifted.set(keyOf(index - 1), value);
      break;
    }
    if (!handled) out[key] = value;
  }
  for (const [key, value] of shifted) out[key] = value;
  return out;
}

/** Replace one trip's check-ins wholesale (used after a removal shift). */
export function writeTripVisits(tripId: string, visits: Record<string, string>): void {
  const all = readVisitMap();
  all[tripId] = visits;
  localStorage.setItem(VISITS_KEY, JSON.stringify(all));
  touchLocalEdit();
}

/** The day's places in plan order, with what the planner needs per row. */
export function planEntries(day: TripDay): PlanEntry[] {
  return dayOrder(day).flatMap((id): PlanEntry[] => {
    const at = findDayEntry(day, id);
    if (!at) return [];
    if (at.kind === "meal") {
      const meal = day.meals[at.index];
      return [{ id, kind: "meal", index: at.index, name: meal.name || meal.place, address: meal.address, note: meal.note || plainText(meal.html), dwellMin: meal.dwellMin || 0, mapsUrl: meal.mapsUrl || "" }];
    }
    const entry = at.kind === "spot" ? day.spots[at.index] : day.hotels[at.index];
    return [{ id, kind: at.kind, index: at.index, name: entry.name, address: entry.address, note: plainText(entry.html).slice(0, 300), dwellMin: entry.dwellMin || 0, mapsUrl: entry.mapsUrl || "" }];
  });
}

/** Sum of the dwell minutes that are set on the day's sights and meals
 *  (and hotels, when one has a value). */
export function dayDwellTotal(day: TripDay): number {
  return [...day.spots, ...day.meals, ...day.hotels].reduce((sum, entry) => sum + (entry.dwellMin || 0), 0);
}

/** Total + how many sights/meals still have no estimate (hotels excluded). */
export function dayDwellStats(day: TripDay): { total: number; set: number; unset: number } {
  const places = [...day.spots, ...day.meals];
  const set = places.filter((entry) => entry.dwellMin).length;
  return { total: dayDwellTotal(day), set, unset: places.length - set };
}

/** "2 小時 30 分" / "45 分" / "3 小時". */
export function formatDwell(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const hours = Math.floor(total / 60);
  const mins = total % 60;
  if (!hours) return `${mins} 分`;
  return mins ? `${hours} 小時 ${mins} 分` : `${hours} 小時`;
}

/** Travel minutes clamped to 0–720. 0 means "not set". */
export function clampTravel(value: unknown): number {
  return clampDwell(value);
}

/** Pull a minutes estimate out of free-text detail, e.g. 「約15分鐘」/ "about 20 min". */
export function minutesFromDetail(detail: string): number {
  const text = detail || "";
  const zh = text.match(/(\d+)\s*分/);
  if (zh) return clampTravel(zh[1]);
  const en = text.match(/(\d+)\s*(?:min|mins|minutes)\b/i);
  return en ? clampTravel(en[1]) : 0;
}

/** Keep detail readable when the user sets travelMin. Preserves non-duration text. */
export function travelDetailFor(minutes: number, previous = ""): string {
  const mins = clampTravel(minutes);
  if (!mins) return previous.trim();
  const label = `約 ${mins} 分鐘`;
  const stripped = previous
    .replace(/約?\s*\d+\s*分鐘?/g, " ")
    .replace(/約?\s*\d+\s*(?:min|mins|minutes)\b/gi, " ")
    .replace(/\s+/g, " ")
    .replace(/^[·,，、\s]+|[·,，、\s]+$/g, "")
    .trim();
  return stripped ? `${stripped}，${label}` : label;
}

/** Normalize "9:5" / "09:05" / "9：05" → "09:05". "" when invalid. */
export function normalizeStartTime(value: unknown): string {
  const raw = asString(value).trim().replace(/：/g, ":");
  const match = raw.match(/^(\d{1,2}):(\d{1,2})$/);
  if (!match) return "";
  const hour = Number(match[1]);
  const minute = Number(match[2]);
  if (!Number.isInteger(hour) || !Number.isInteger(minute) || hour > 23 || minute > 59) return "";
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

/** Minutes from midnight for an HH:MM string, or null. */
export function minutesFromClock(value: string): number | null {
  const clock = normalizeStartTime(value);
  if (!clock) return null;
  const [hour, minute] = clock.split(":").map(Number);
  return hour * 60 + minute;
}

/** "09:05" from minutes-from-midnight (wraps past midnight). */
export function formatClock(minutes: number): string {
  const total = ((Math.round(minutes) % 1440) + 1440) % 1440;
  const hour = Math.floor(total / 60);
  const minute = total % 60;
  return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

const PLANNER_MODES = ["步行", "電車", "地鐵", "巴士", "的士", "其他"] as const;
export type PlannerMode = (typeof PLANNER_MODES)[number];
export const LEG_TRAVEL_MODES: readonly PlannerMode[] = PLANNER_MODES;

export function normalizePlannerMode(value: unknown): string {
  const mode = asString(value).trim();
  if (!mode) return "";
  if ((PLANNER_MODES as readonly string[]).includes(mode)) return mode;
  if (/步行|行路|walk/i.test(mode)) return "步行";
  if (/電車|tram|有軌/i.test(mode)) return "電車";
  if (/地鐵|捷運|metro|subway/i.test(mode)) return "地鐵";
  if (/巴士|公車|bus/i.test(mode)) return "巴士";
  if (/的士|計程車|taxi/i.test(mode)) return "的士";
  if (/火車|高鐵|train|rail/i.test(mode)) return "其他";
  return mode.slice(0, 12);
}

function entryDisplayName(day: TripDay, entryId: string): string {
  const at = findDayEntry(day, entryId);
  if (!at) return "";
  if (at.kind === "meal") {
    const meal = day.meals[at.index];
    return (meal?.name || meal?.place || "").trim();
  }
  const entry = at.kind === "spot" ? day.spots[at.index] : day.hotels[at.index];
  return (entry?.name || "").trim();
}

function entryMapsQuery(day: TripDay, entryId: string): string {
  const at = findDayEntry(day, entryId);
  if (!at) return "";
  if (at.kind === "meal") {
    const meal = day.meals[at.index];
    return (meal?.mapsUrl || meal?.address || meal?.place || meal?.name || "").trim();
  }
  const entry = at.kind === "spot" ? day.spots[at.index] : day.hotels[at.index];
  return (entry?.mapsUrl || entry?.address || entry?.name || "").trim();
}

/** After a reorder/remove, keep paired rides pointing at the new previous stop. */
export function syncRideEndpoints(day: TripDay): TripDay {
  const order = dayOrder(day);
  if (!order.length) return day;
  let changed = false;
  const rides = day.rides.map((ride) => {
    if (!ride.entry) return ride;
    const index = order.indexOf(ride.entry);
    if (index < 0) return ride;
    const to = entryDisplayName(day, ride.entry) || ride.to;
    const from = index > 0 ? entryDisplayName(day, order[index - 1]) || ride.from : ride.from;
    if (from === ride.from && to === ride.to && (!to || ride.spot === to || !ride.spot)) return ride;
    changed = true;
    return { ...ride, from, to, spot: ride.spot ? to : ride.spot };
  });
  return changed ? { ...day, rides } : day;
}

export type LegTravelInput = {
  travelMin?: number | null;
  mode?: string | null;
  note?: string | null;
};

/** Upsert the ride that lands on `toEntryId` (inter-stop leg). Clear with
 *  travelMin null + empty mode/note to drop a sparse planner-only ride. */
export function setLegTravel(trip: TripBook, dayId: string, toEntryId: string, input: LegTravelInput): TripBook {
  return mapDay(trip, dayId, (raw) => {
    const day = withTimeline(raw);
    if (!day.timeline.includes(toEntryId) && !findDayEntry(day, toEntryId)) return raw;
    const order = dayOrder(day);
    const index = order.indexOf(toEntryId);
    const toName = entryDisplayName(day, toEntryId);
    if (!toName) return raw;
    const fromName = index > 0 ? entryDisplayName(day, order[index - 1]) : "";
    const travel = input.travelMin === undefined ? undefined : clampTravel(input.travelMin);
    const mode = input.mode === undefined ? undefined : normalizePlannerMode(input.mode);
    const note = input.note === undefined ? undefined : asString(input.note).trim().slice(0, 120);
    const existingIndex = day.rides.findIndex((ride) => ride.entry === toEntryId);
    const existing = existingIndex >= 0 ? day.rides[existingIndex] : null;

    if (!existing) {
      const nextTravel = travel || 0;
      const nextMode = mode || "";
      const nextNote = note || "";
      if (!nextTravel && !nextMode && !nextNote) return day;
      const ride: Ride = {
        from: fromName || "出發",
        to: toName,
        mode: nextMode,
        detail: nextTravel ? travelDetailFor(nextTravel) : "",
        price: "",
        note: nextNote,
        spot: toName,
        entry: toEntryId,
        ...(nextTravel ? { travelMin: nextTravel } : {}),
      };
      return { ...day, rides: [...day.rides, ride] };
    }

    const copy: Ride = {
      ...existing,
      from: fromName || existing.from,
      to: toName,
      spot: existing.spot ? toName : existing.spot,
    };
    if (travel !== undefined) {
      if (travel) {
        copy.travelMin = travel;
        copy.detail = travelDetailFor(travel, existing.detail);
      } else {
        delete copy.travelMin;
        copy.detail = travelDetailFor(0, existing.detail.replace(/約?\s*\d+\s*分鐘?/g, " ").replace(/\s+/g, " ").trim());
      }
    }
    if (mode !== undefined) copy.mode = mode;
    if (note !== undefined) copy.note = note;

    const sparse = !copy.travelMin && !copy.mode && !copy.detail && !copy.price && !copy.note;
    const rides = [...day.rides];
    if (sparse) rides.splice(existingIndex, 1);
    else rides[existingIndex] = copy;
    return { ...day, rides };
  });
}

/** Set or clear the day's optional start clock (HH:MM). */
export function setDayStartTime(trip: TripBook, dayId: string, startTime: string | null): TripBook {
  const clock = startTime ? normalizeStartTime(startTime) : "";
  return mapDay(trip, dayId, (day) => {
    if (!clock) {
      if (!day.startTime) return day;
      const copy = { ...day };
      delete copy.startTime;
      return copy;
    }
    if (day.startTime === clock) return day;
    return { ...day, startTime: clock };
  });
}

/** Ride attached to a destination entry id, if any. */
export function rideForEntry(day: TripDay, entryId: string): Ride | null {
  return day.rides.find((ride) => ride.entry === entryId) || null;
}

/** Resolved travel minutes for a ride (structured field, else detail text). */
export function rideTravelMin(ride: Ride | null | undefined): number {
  if (!ride) return 0;
  return clampTravel(ride.travelMin) || minutesFromDetail(ride.detail);
}

/** Sum of inter-stop travel minutes that are set on the day. */
export function dayTravelTotal(day: TripDay): number {
  const order = new Set(dayOrder(day));
  return day.rides.reduce((sum, ride) => {
    if (ride.entry && !order.has(ride.entry)) return sum;
    return sum + rideTravelMin(ride);
  }, 0);
}

export type StopSchedule = {
  entryId: string;
  travelBeforeMin: number;
  dwellMin: number;
  arriveMin: number | null;
  leaveMin: number | null;
};

export type DaySchedule = {
  startMin: number | null;
  stops: StopSchedule[];
  travelTotal: number;
  dwellTotal: number;
  endMin: number | null;
};

/** Planned arrive/leave windows from startTime + travelMin + dwellMin.
 *  Missing start or a missing dwell breaks the clock for later stops. */
export function daySchedule(day: TripDay): DaySchedule {
  const entries = planEntries(day);
  const startMin = day.startTime ? minutesFromClock(day.startTime) : null;
  let cursor = startMin;
  let travelTotal = 0;
  const stops: StopSchedule[] = entries.map((entry) => {
    const travelBeforeMin = rideTravelMin(rideForEntry(day, entry.id));
    if (travelBeforeMin) travelTotal += travelBeforeMin;
    const dwellMin = entry.dwellMin || 0;
    const arriveMin = cursor == null ? null : cursor + travelBeforeMin;
    const leaveMin = arriveMin == null || !dwellMin ? null : arriveMin + dwellMin;
    cursor = leaveMin;
    return { entryId: entry.id, travelBeforeMin, dwellMin, arriveMin, leaveMin };
  });
  return {
    startMin,
    stops,
    travelTotal,
    dwellTotal: dayDwellTotal(day),
    endMin: stops.length ? stops[stops.length - 1].leaveMin : startMin,
  };
}

/** Client-side Google Maps directions URL between two place queries. */

/** Compact arrive/leave label for timeline UI. Empty when no startTime clock. */
export function stopClockLabel(stop: StopSchedule | undefined | null): string {
  if (!stop || stop.arriveMin == null) return "";
  const arrive = formatClock(stop.arriveMin);
  if (stop.leaveMin == null) return `到 ${arrive}`;
  return `${arrive}–${formatClock(stop.leaveMin)}`;
}

export function directionsUrl(fromQuery: string, toQuery: string): string {
  const origin = fromQuery.trim();
  const destination = toQuery.trim();
  if (!origin || !destination) return "";
  return `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(origin)}&destination=${encodeURIComponent(destination)}`;
}

/** Directions between two timeline entry ids on a day. */
export function legDirectionsUrl(day: TripDay, fromEntryId: string, toEntryId: string): string {
  return directionsUrl(entryMapsQuery(day, fromEntryId), entryMapsQuery(day, toEntryId));
}

/** Turn a wish into a real day entry (souvenir shops become sights tagged 手信).
 *  The caller removes the wish afterwards. */
export function promoteWishToDay(trip: TripBook, wish: WishPlace, dwellMin?: number | null): { trip: TripBook; id: string } {
  return addDayPlace(trip, wish.dayId, {
    kind: wish.kind === "meal" ? "meal" : "sight",
    name: wish.name,
    note: wish.note,
    dwellMin: dwellMin ?? null,
    badge: wish.kind === "souvenir" ? "手信" : "",
  });
}
