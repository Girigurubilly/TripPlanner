import {
  cityLabel,
  dayDates,
  hotelVisitKey,
  mealVisitKey,
  planItems,
  stopClockLabel,
  todayDay,
  visitKey,
  type NextStop,
  type Ride,
  type StopSchedule,
  type BookingStatus,
  type TripBook,
  type TripCallout,
  type TripDay,
  type TripHotel,
  type TripMeal,
  type TripSpot,
} from "./trip.ts";

export type Bookable = {
  name: string;
  badge?: string;
  html?: string;
  note?: string;
  detail?: string;
  bookingStatus?: BookingStatus;
};

const NEEDED_RE = /未訂|尚未訂|要訂位|要先確認|未核實已訂|目前未訂/;
const BOOKED_RE = /已訂|已確認/;

/** Resolve a chip from an explicit field, then 已訂/未訂 in badge or text. */
export function bookingStatusOf(item: Bookable): BookingStatus | undefined {
  if (item.bookingStatus === "booked" || item.bookingStatus === "needed") return item.bookingStatus;
  const blob = [item.badge, item.name, item.note, item.detail, item.html?.replace(/<[^>]+>/g, " ")]
    .filter(Boolean)
    .join(" ");
  if (NEEDED_RE.test(blob)) return "needed";
  if (BOOKED_RE.test(blob)) return "booked";
  return undefined;
}

const WALK_RE = /步行|行路|walk/i;
const TRANSFER_RE = /飛機|航班|火車|特快|高鐵|的士|計程車|taxi|flight|train|express|malpensa|地鐵|捷運|巴士|機場|airport|登機|行李/i;

/** Train / flight / taxi (and buffers) vs a short walk between nearby sights. */
export function isTransferRide(ride: Ride): boolean {
  const blob = `${ride.mode} ${ride.from} ${ride.to} ${ride.detail} ${ride.note}`;
  if (WALK_RE.test(ride.mode) && !TRANSFER_RE.test(blob.replace(WALK_RE, ""))) return false;
  if (TRANSFER_RE.test(blob)) return true;
  if (!ride.entry && !WALK_RE.test(ride.mode)) return true;
  return false;
}

export function dayCities(day: TripDay): string[] {
  if (day.cities?.length) {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const city of day.cities) {
      const key = city.trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(city.trim());
    }
    if (out.length) return out;
  }
  return day.city.trim() ? [day.city.trim()] : [];
}

export type CityDay = {
  day: TripDay;
  index: number;
  date: Date | null;
  hint: string;
};

export type CityChapter = {
  city: string;
  label: string;
  start: Date | null;
  end: Date | null;
  days: CityDay[];
};

function cityKey(city: string): string {
  return city.trim().toLowerCase().replace(/\s+/g, "");
}

/** A day appears in every city it visits that date. Order is first appearance. */
export function cityChapters(trip: TripBook): CityChapter[] {
  const dates = dayDates(trip);
  const order: string[] = [];
  const buckets = new Map<string, { city: string; days: CityDay[] }>();
  trip.days.forEach((day, index) => {
    const date = dates[index] ?? null;
    for (const city of dayCities(day)) {
      const key = cityKey(city);
      if (!key) continue;
      if (!buckets.has(key)) {
        order.push(key);
        buckets.set(key, { city, days: [] });
      }
      buckets.get(key)!.days.push({ day, index, date, hint: "" });
    }
  });
  return order.map((key) => {
    const bucket = buckets.get(key)!;
    const dated = bucket.days.map((item) => item.date).filter((date): date is Date => date instanceof Date);
    const start = dated[0] ?? null;
    const end = dated[dated.length - 1] ?? start;
    const days = bucket.days.map((item, i, list) => ({
      ...item,
      hint: hintInChapter(item, i, list, trip),
    }));
    return {
      city: bucket.city,
      label: cityLabel(bucket.city, trip.cityNames),
      start,
      end,
      days,
    };
  });
}

function hintInChapter(item: CityDay, i: number, list: CityDay[], trip: TripBook): string {
  const title = item.day.title || "";
  if (/抵達|到達/.test(title) && i === 0) return "抵達";
  if (i === list.length - 1) return /回程|返/.test(title) ? "回程" : "出發";
  if (i === 0) return "抵達";
  return shortDayHint(title);
}

/** Short label for a date pill: keep first/last as 抵達／出發, middle days as a brief title. */
export function shortDayHint(title: string): string {
  const raw = title.trim();
  if (!raw) return "";
  if (/藝術三角/.test(raw)) return "藝術三角";
  if (/學院美術館|Accademia/i.test(raw)) return "學院美術館";
  if (/Uffizi|烏菲茲/.test(raw)) return "Uffizi";
  if (/Ghiberti|大教堂/.test(raw) && !/天台/.test(raw)) return "大教堂";
  if (/聖誕/.test(raw)) return "聖誕日";
  if (raw.length <= 6) return raw;
  const cut = raw.split(/同|與|和|·|，|,/)[0]?.trim() || raw;
  return cut.length <= 8 ? cut : cut.slice(0, 8);
}

const WEEKDAY_ZH = ["星期日", "星期一", "星期二", "星期三", "星期四", "星期五", "星期六"];
const WEEKDAY_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_EN = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function formatDayDate(date: Date | null, locale: "zh-HK" | "en" = "zh-HK"): string {
  if (!date) return "";
  const day = date.getDate();
  const weekday = (locale === "en" ? WEEKDAY_EN : WEEKDAY_ZH)[date.getDay()];
  if (locale === "en") return `${day} ${MONTH_EN[date.getMonth()]} · ${weekday}`;
  return `${day} ${MONTH_EN[date.getMonth()]} · ${weekday}`;
}

export function formatCityRange(start: Date | null, end: Date | null): string {
  if (!start) return "";
  const a = start.getDate();
  if (!end || end.getTime() === start.getTime()) return String(a);
  return `${a}–${end.getDate()}`;
}

export type ToBookItem = {
  dayId: string;
  dayLabel: string;
  name: string;
  kind: "spot" | "meal" | "hotel" | "ride";
  price?: string;
  /** Present for a sight, meal, or hotel so the UI can update bookingStatus. */
  entryId?: string;
  /** Index in day.rides when kind is "ride". */
  rideIndex?: number;
};

export function bookingDisplayName(name: string): string {
  if (/五日通票/.test(name) && /走廊/.test(name)) return "五日通票 + 走廊";
  if (/Ghiberti/i.test(name)) return "Ghiberti Pass";
  return name;
}

export function stillToBook(trip: TripBook): ToBookItem[] {
  const out: ToBookItem[] = [];
  for (const day of trip.days) {
    const push = (name: string, kind: ToBookItem["kind"], item: Bookable) => {
      if (bookingStatusOf(item) === "needed") out.push({ dayId: day.id, dayLabel: day.label, name: bookingDisplayName(name), kind, price: "price" in item ? (item as { price?: string }).price : undefined });
    };
    for (const spot of day.spots) push(spot.name, "spot", spot);
    for (const meal of day.meals) push(meal.name || meal.place, "meal", meal);
    for (const hotel of day.hotels) push(hotel.name, "hotel", hotel);
    for (const ride of day.rides) push(`${ride.mode} ${ride.from}→${ride.to}`.trim(), "ride", { name: ride.to, detail: `${ride.detail} ${ride.note}`, bookingStatus: ride.bookingStatus });
    for (const callout of day.callouts || []) {
      if (callout.tone === "warning" && /未核實|未訂|要先確認|要書面/.test(`${callout.lead || ""} ${callout.text}`)) {
        const label = callout.lead || callout.text;
        const already = out.some((item) => {
          if (item.dayId !== day.id) return false;
          return (
            item.name.includes(label.slice(0, 6)) ||
            label.includes(item.name.slice(0, 6)) ||
            (item.name.includes("B-Roof") && /聖誕午餐|改菜/.test(label)) ||
            (/午餐|晚餐|B-Roof|Ménagère/.test(item.name) && /午餐|晚餐|改菜|訂位/.test(label))
          );
        });
        if (!already) out.push({ dayId: day.id, dayLabel: day.label, name: label, kind: "meal" });
      }
    }
  }
  return out;
}

export function entryCallouts(item: { callouts?: TripCallout[]; hours?: string; html?: string; note?: string; detail?: string }): TripCallout[] {
  if (item.callouts?.length) return item.callouts;
  return [];
}

export function dateOfDay(trip: TripBook, dayId: string): Date | null {
  const index = trip.days.findIndex((day) => day.id === dayId);
  if (index < 0) return null;
  return dayDates(trip)[index] ?? null;
}

export function hotelForChapter(trip: TripBook, chapter: CityChapter): TripHotel | undefined {
  for (const item of chapter.days) {
    const hotel = item.day.hotels[0];
    if (hotel) return hotel;
  }
  return undefined;
}

export type DayMetaParts = {
  start: string;
  walk: string;
};

/** Day-total walking, never phrased as a walk from an arrival airport. */
export function dayWalkLabel(day: TripDay, locale: "zh-HK" | "en" = "zh-HK"): string {
  const walk = day.walkHtml.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  const km = walk.match(/([\d.]+)\s*km/i)?.[1];
  if (!km) return "";
  return locale === "en" ? `About ${km} km walking today` : `今日步行約 ${km} km`;
}

export function dayMetaParts(day: TripDay, locale: "zh-HK" | "en" = "zh-HK"): DayMetaParts {
  let start = "";
  if (day.startTime) {
    if (/抵達|到達/.test(day.title)) start = locale === "en" ? `Arrive ${day.startTime}` : `${day.startTime} 抵達`;
    else start = day.startTime;
  }
  return { start, walk: dayWalkLabel(day, locale) };
}

export function dayMetaLine(day: TripDay, locale: "zh-HK" | "en" = "zh-HK"): string {
  const { start, walk } = dayMetaParts(day, locale);
  return [start, walk].filter(Boolean).join("  ");
}

const CLOCK_AT = /^\d{1,2}:\d{2}$/;

/** Prefer an explicit `at` phrase or slot over a schedule clock inherited from day.startTime.
 *  Airport arrival must not be reused on a later luggage stop. */
export function displayStopTime(at: string | undefined, stop?: StopSchedule | null): string {
  const explicit = (at || "").trim();
  if (explicit && !CLOCK_AT.test(explicit)) return explicit;
  const computed = stopClockLabel(stop);
  if (explicit && CLOCK_AT.test(explicit)) {
    if (!computed) return `到 ${explicit}`;
    return computed;
  }
  return computed;
}

/** Slim sticky 下一站 only when the followed next-stop card is off-screen. */
export function pinNextStop(cardVisible: boolean, hasNext: boolean): boolean {
  return hasNext && !cardVisible;
}

const CLOCK_HM = /^(\d{1,2}):(\d{2})$/;

export function clockMinutes(at: string | undefined | null): number | null {
  const match = (at || "").trim().match(CLOCK_HM);
  if (!match) return null;
  return Number(match[1]) * 60 + Number(match[2]);
}

export function minutesOfDay(now: Date): number {
  return now.getHours() * 60 + now.getMinutes();
}

/** Short label for the sticky 下一站 bar: "Poldi Pezzoli", not "Museo Poldi P…". */
export function shortStopName(name: string): string {
  const raw = name.trim();
  if (!raw) return "";
  if (/Uffizi|烏菲茲/.test(raw) && /走廊|五日通票/.test(raw)) return "烏菲茲";
  if (/瓦薩里走廊/.test(raw)) return "瓦薩里走廊";
  const stripped = raw
    .replace(/^(Museo Nazionale del|Museo del|Museo di|Museo|Museum|Galleria dell[’']|Galleria degli|Galleria di|Galleria|Basilica di|Basilica|Pinacoteca di|Pinacoteca|Grand Hotel|Hotel)\s+/i, "")
    .split(/[，,（(·]/)[0]
    .trim();
  return stripped || raw;
}

/** Default stacked title for the Uffizi ticket card: never split inside 走/廊. */
export function spotTitleLines(name: string): string[] {
  if (/Uffizi|烏菲茲/.test(name) && /五日通票/.test(name) && /走廊/.test(name)) {
    return ["烏菲茲", "五日通票 + 走廊"];
  }
  return [name];
}

/** Body of an expanded notice/callout, without repeating the already-visible lead. */
export function noticeSupplement(lead: string | undefined, text: string | undefined): string {
  const title = (lead || "").trim();
  const body = (text || "").trim();
  if (!body || body === title) return "";
  if (title && body.startsWith(title)) return body.slice(title.length).replace(/^[\s。．、；;：:]+/, "").trim();
  return body;
}

export type FollowedStop = NextStop & { entryId: string; name: string };

export function followNextStop(
  day: TripDay,
  visits: Record<string, string>,
  leftAbove: Iterable<string> = [],
  opts?: { now?: Date; useClock?: boolean; schedule?: StopSchedule[] },
): FollowedStop | null {
  const left = new Set(leftAbove);
  const sched = new Map((opts?.schedule || []).map((stop) => [stop.entryId, stop]));
  const items = planItems(day);
  let ride = null as NextStop["ride"];
  let done = 0;
  let total = 0;
  const pending: Array<Omit<FollowedStop, "done" | "total">> = [];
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
    const record =
      item.kind === "spot" ? day.spots[item.index] : item.kind === "meal" ? day.meals[item.index] : day.hotels[item.index];
    if (!record) {
      ride = null;
      continue;
    }
    total += 1;
    if (visits[key]) done += 1;
    pending.push({
      entry: { kind: item.kind, index: item.index },
      num: item.num,
      key,
      ride,
      entryId: record.id,
      name: record.name,
    });
    ride = null;
  }
  const nowMin = opts?.useClock && opts.now ? minutesOfDay(opts.now) : null;
  const starts = pending.map((row) => clockMinutes(rowEntryAt(day, row)) ?? sched.get(row.entryId)?.arriveMin ?? null);
  const hasClocks = nowMin != null && starts.filter((value) => value != null).length >= 1;

  const pastByClock = (index: number): boolean => {
    if (!hasClocks || nowMin == null) return false;
    const laterStarted = pending.some((row, j) => {
      if (j <= index) return false;
      const start = starts[j];
      return start != null && nowMin >= start;
    });
    if (laterStarted) return true;
    const leave = sched.get(pending[index].entryId)?.leaveMin;
    return leave != null && nowMin >= leave;
  };

  const remaining = pending.filter((row, index) => !visits[row.key] && !pastByClock(index));
  if (!remaining.length) return null;

  let lastLeft = -1;
  pending.forEach((row, index) => {
    if (left.has(row.entryId)) lastLeft = index;
  });
  const target = remaining.find((row) => pending.findIndex((item) => item.entryId === row.entryId) > lastLeft) || null;
  if (!target) return null;
  return { ...target, done, total };
}

function rowEntryAt(day: TripDay, row: { entry: { kind: string; index: number } }): string | undefined {
  const rec =
    row.entry.kind === "spot"
      ? day.spots[row.entry.index]
      : row.entry.kind === "meal"
        ? day.meals[row.entry.index]
        : day.hotels[row.entry.index];
  return rec?.at;
}

export function planHasTransfer(day: TripDay): boolean {
  return planItems(day).some((item) => item.kind === "ride" && isTransferRide(item.ride));
}

export type { TripCallout, TripSpot, TripMeal, Ride };


const LONG_LEG_MIN = 90;

function addClock(start: string, minutes: number): string | null {
  const match = start.trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const startMin = Number(match[1]) * 60 + Number(match[2]);
  const end = startMin + minutes;
  if (end < 0) return null;
  const days = Math.floor(end / 1440);
  const clock = ((end % 1440) + 1440) % 1440;
  const hh = String(Math.floor(clock / 60)).padStart(2, "0");
  const mm = String(clock % 60).padStart(2, "0");
  if (days === 1) return `翌日 ${hh}:${mm}`;
  if (days > 1) return null;
  return `${hh}:${mm}`;
}

/** Short legs stay in minutes; legs over ~90 minutes use hours, never "約 400 分". */
export function formatLegDuration(
  minutes: number,
  opts?: { at?: string; locale?: "zh-HK" | "en" },
): string {
  const mins = Math.max(0, Math.round(minutes));
  if (!mins) return "";
  const locale = opts?.locale || "zh-HK";
  const en = locale === "en";
  if (mins <= LONG_LEG_MIN) return en ? `About ${mins} min` : `約 ${mins} 分`;
  const hours = Math.floor(mins / 60);
  const rem = mins % 60;
  const dur = en
    ? rem
      ? `about ${hours} hour${hours === 1 ? "" : "s"} ${rem} min`
      : `about ${hours} hour${hours === 1 ? "" : "s"}`
    : rem
      ? `約 ${hours} 小時 ${rem} 分`
      : `約 ${hours} 小時`;
  const clock = (opts?.at || "").trim();
  if (/^\d{1,2}:\d{2}$/.test(clock)) {
    const end = addClock(clock, mins);
    // Only attach a same-day (or next-calendar-day) range when the end is reliable.
    if (end && !end.startsWith("翌日")) return en ? `${clock}–${end} (${dur})` : `${clock}–${end}（${dur}）`;
  }
  return en ? dur.charAt(0).toUpperCase() + dur.slice(1) : dur;
}

/** One home: the Plan page. During the trip it lands on today (expanded
 *  and scrolled to by the overview); before/after, on the first day. */
export function landingTab(trip: TripBook, now = new Date()): { tab: "plan"; dayId: string } {
  const today = todayDay(trip, now);
  return { tab: "plan", dayId: today?.id || trip.days[0]?.id || "" };
}

export function tripHasStarted(trip: TripBook, now = new Date()): boolean {
  return Boolean(todayDay(trip, now));
}

function plainCell(html: string): string {
  return html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
}

export function overviewBookingRows(html: string): { name: string; status?: BookingStatus }[] {
  if (!html) return [];
  const rows: { name: string; status?: BookingStatus }[] = [];
  const re = /<tr\b[^>]*>([\s\S]*?)<\/tr>/gi;
  let match: RegExpExecArray | null;
  while ((match = re.exec(html))) {
    const cells = [...match[1].matchAll(/<t[dh]\b[^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((cell) => plainCell(cell[1]));
    if (cells.length < 2) continue;
    const name = cells[0];
    const statusText = cells[cells.length - 1];
    if (!name || name === "項目" || name === "已訂") continue;
    let status: BookingStatus | undefined;
    if (NEEDED_RE.test(statusText)) status = "needed";
    else if (BOOKED_RE.test(statusText)) status = "booked";
    else status = bookingStatusOf({ name, badge: statusText, note: cells.join(" ") });
    if (!status) continue;
    rows.push({ name, status });
  }
  return rows;
}

export function bookingItemKey(name: string, detail = ""): string {
  const blob = `${name} ${detail}`;
  const code = blob.match(/\b(?:CX|VY|FR|AZ|BA|LH|IB|U2|W6)\s*\d{2,4}\b/i);
  if (code) return `code:${code[0].replace(/\s+/g, "").toUpperCase()}`;
  if (/Cavour/i.test(blob)) return "hotel:cavour";
  if (/Baglioni/i.test(blob)) return "hotel:baglioni";
  if (/Novotel/i.test(blob)) return "hotel:novotel";
  if (/Ghiberti/i.test(blob)) return "ticket:ghiberti";
  if (/Uffizi|五日通票/i.test(blob)) return "ticket:uffizi";
  if (/Brera/i.test(blob)) return "ticket:brera";
  if (/天台|rooftop|Duomo/i.test(blob) && /升降|天台|rooftop/i.test(blob)) return "ticket:duomo-roof";
  if (/Prado/i.test(blob)) return "ticket:prado";
  if (/Bernab[eé]u/i.test(blob)) return "ticket:bernabeu";
  if (/B-?Roof/i.test(blob)) return "meal:broof";
  if (/Ménagère|Menagere/i.test(blob)) return "meal:menagere";
  if (/Cenacolo|最後的晚餐/i.test(blob)) return "ticket:cenacolo";
  if (/Alter Bar/i.test(blob)) return "meal:alter";
  if (/Candlelight/i.test(blob)) return "ticket:candlelight";
  if (/Accademia|學院美術館/i.test(blob)) return "ticket:accademia";
  return `name:${bookingDisplayName(name).toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, " ").trim()}`;
}

export type BookingTally = {
  done: number;
  total: number;
  booked: { key: string; name: string }[];
  needed: ToBookItem[];
};

export function bookingTally(trip: TripBook, checks: Record<string, boolean> = {}): BookingTally {
  const map = new Map<
    string,
    { key: string; name: string; status: BookingStatus; dayId: string; dayLabel: string; kind: ToBookItem["kind"]; price?: string; entryId?: string; rideIndex?: number }
  >();
  const put = (
    key: string,
    item: { name: string; status: BookingStatus; dayId: string; dayLabel: string; kind: ToBookItem["kind"]; price?: string; entryId?: string; rideIndex?: number },
  ) => {
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { key, ...item, name: bookingDisplayName(item.name) });
      return;
    }
    if (item.status === "booked") prev.status = "booked";
    if (!prev.price && item.price) prev.price = item.price;
    if (prev.entryId == null && item.entryId) prev.entryId = item.entryId;
    if (prev.rideIndex == null && item.rideIndex != null) prev.rideIndex = item.rideIndex;
  };

  for (const day of trip.days) {
    const add = (
      name: string,
      kind: ToBookItem["kind"],
      item: Bookable & { price?: string; id?: string },
      detail = "",
      extra: { entryId?: string; rideIndex?: number } = {},
    ) => {
      const status = bookingStatusOf({ ...item, name });
      if (!status) return;
      put(bookingItemKey(name, `${detail} ${item.badge || ""} ${item.html || ""}`), {
        name,
        status,
        dayId: day.id,
        dayLabel: day.label,
        kind,
        price: item.price,
        entryId: extra.entryId ?? item.id,
        rideIndex: extra.rideIndex,
      });
    };
    for (const spot of day.spots) add(spot.name, "spot", spot);
    for (const meal of day.meals) add(meal.name || meal.place, "meal", meal);
    for (const hotel of day.hotels) add(hotel.name, "hotel", hotel);
    day.rides.forEach((ride, rideIndex) => {
      add(`${ride.mode} ${ride.from}→${ride.to}`.trim(), "ride", { name: ride.to, detail: `${ride.detail} ${ride.note}`, bookingStatus: ride.bookingStatus, price: ride.price }, `${ride.detail} ${ride.note}`, { rideIndex });
    });
  }

  for (const row of overviewBookingRows(trip.overviewHtml || "")) {
    put(bookingItemKey(row.name), {
      name: row.name,
      status: row.status || "needed",
      dayId: trip.days[0]?.id || "",
      dayLabel: "",
      kind: "spot",
    });
  }

  // Legacy HTML checkboxes may still mark overview-table rows. They must not
  // override a structured item whose bookingStatus now lives on the trip itself.
  for (const [raw, on] of Object.entries(checks)) {
    const key = bookingItemKey(raw, raw);
    const prev = map.get(key) || [...map.values()].find((item) => raw.includes(item.name) || item.name.includes(raw.slice(0, 8)));
    if (prev && prev.entryId == null && prev.rideIndex == null) prev.status = on ? "booked" : "needed";
  }

  const booked = [...map.values()].filter((item) => item.status === "booked").map((item) => ({ key: item.key, name: item.name }));
  const needed = [...map.values()]
    .filter((item) => item.status === "needed")
    .map((item) => ({ dayId: item.dayId, dayLabel: item.dayLabel, name: item.name, kind: item.kind, price: item.price, entryId: item.entryId, rideIndex: item.rideIndex }));
  return { done: booked.length, total: booked.length + needed.length, booked, needed };
}
