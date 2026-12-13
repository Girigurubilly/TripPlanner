import { useEffect, useMemo, useRef, useState } from "react";
import {
  bookingStatusOf,
  bookingTally,
  cityChapters,
  clockMinutes,
  dayCities,
  dayWalkLabel,
  formatCityRange,
  formatDayDate,
  hotelForChapter,
  tripHasStarted,
  type CityChapter,
  type ToBookItem,
} from "@/lib/trip-read";
import { cityLabel, dayDates, todayDay, toggleBookingStatus, type DayEntry, type Ride, type TripBook, type TripDay } from "@/lib/trip";
import { getLocale, t } from "@/lib/i18n";
import { BookChip, SecHead } from "./trip-chrome";

/* ------------------------------------------------------------------ */
/* Derived presentation helpers — everything below reads only the     */
/* imported trip JSON. No trip-specific content lives in this file.   */
/* ------------------------------------------------------------------ */

type OverviewEntry = {
  entry: DayEntry;
  id: string;
  kind: DayEntry["kind"];
  name: string;
  at?: string;
  price?: string;
  address?: string;
  hours?: string;
  image?: string;
  badge?: string;
  slot?: string;
  context: string;
  status?: "booked" | "needed";
};

/** Plain text from a sanitized HTML field, for one-line context. */
function plainText(html: string): string {
  return html
    .replace(/<br\s*\/?>/gi, " ")
    .replace(/<\/p>|<\/li>|<\/div>|<\/h\d>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();
}

const CONTEXT_CUTS = ["計劃時間", "開放／時段", "開放/時段", "費用", "歷史簡介", "簡介", "安全／注意事項", "攝影建議", "深度導覽"];

/** One readable line of context for an entry: its own note first, then the
 *  opening sentence of its detail HTML (skipping boilerplate headings). */
function entryContext(note: string | undefined, html: string | undefined): string {
  const own = (note || "").trim();
  if (own) return own.length > 110 ? `${own.slice(0, 110)}…` : own;
  let text = plainText(html || "");
  text = text.replace(/^今日安排[（(][^）)]*[）)]\s*[:：]?\s*/, "").replace(/^今日安排\s*[:：]?\s*/, "");
  for (const cut of CONTEXT_CUTS) {
    const at = text.indexOf(cut);
    if (at > 12) text = text.slice(0, at).trim();
  }
  const sentence = text.match(/^[^。！？]{8,110}[。！？]/);
  const line = (sentence ? sentence[0] : text.slice(0, 110)).trim();
  return line.length > 110 ? `${line.slice(0, 110)}…` : line;
}

/** Day timeline for the overview card: the day's own timeline order when
 *  present, otherwise every entry sorted by its clock. Same entries the
 *  day screen and map render — no parallel data. */
function dayEntries(day: TripDay): OverviewEntry[] {
  const all: OverviewEntry[] = [
    ...day.spots.map((item, index) => ({
      entry: { kind: "spot", index } as DayEntry,
      id: item.id,
      kind: "spot" as const,
      name: item.name,
      at: item.at,
      price: item.price,
      address: item.address,
      hours: item.hours,
      image: item.image,
      badge: item.badge,
      context: entryContext(undefined, item.html),
      status: bookingStatusOf(item),
    })),
    ...day.meals.map((item, index) => ({
      entry: { kind: "meal", index } as DayEntry,
      id: item.id,
      kind: "meal" as const,
      name: item.name,
      at: item.at,
      price: item.price,
      address: item.address,
      hours: item.hours,
      image: item.image,
      badge: item.badge,
      slot: item.slot,
      context: entryContext(item.note, item.html),
      status: bookingStatusOf(item),
    })),
    ...day.hotels.map((item, index) => ({
      entry: { kind: "hotel", index } as DayEntry,
      id: item.id,
      kind: "hotel" as const,
      name: item.name,
      at: item.at,
      price: item.price,
      address: item.address,
      hours: item.hours,
      image: item.image,
      badge: item.badge,
      context: entryContext(undefined, item.html),
      status: bookingStatusOf(item),
    })),
  ];
  if (day.timeline.length) {
    const byId = new Map(all.map((item) => [item.id, item]));
    const ordered = day.timeline.flatMap((id) => {
      const hit = byId.get(id);
      return hit ? [hit] : [];
    });
    if (ordered.length) return ordered;
  }
  return [...all].sort(
    (a, b) => (clockMinutes(a.at) ?? Number.MAX_SAFE_INTEGER) - (clockMinutes(b.at) ?? Number.MAX_SAFE_INTEGER),
  );
}

const KIND_ICON: Record<DayEntry["kind"], string> = { spot: "📷", meal: "🍽️", hotel: "🛏️" };

/** City colour by chapter order, so any trip gets the same visual system. */
function cityToneClass(trip: TripBook, city: string): string {
  const order: string[] = [];
  for (const day of trip.days) {
    for (const item of dayCities(day)) {
      const key = item.trim().toLowerCase();
      if (key && !order.includes(key)) order.push(key);
    }
  }
  const index = order.indexOf(city.trim().toLowerCase());
  return `tone-${(index < 0 ? 0 : index) % 5}`;
}

function dayHeroImage(day: TripDay, entries: OverviewEntry[]): string {
  return day.images.find((image) => image.src)?.src || entries.find((item) => item.image)?.image || "";
}

type DayPart = "morning" | "afternoon" | "evening";

function partOf(at: string | undefined, previous: DayPart): DayPart {
  const mins = clockMinutes(at);
  if (mins == null) return previous;
  if (mins < 12 * 60) return "morning";
  if (mins < 18 * 60) return "afternoon";
  return "evening";
}

const PART_KEY = {
  morning: "read.morning",
  afternoon: "read.afternoon",
  evening: "read.evening",
} as const;

/* ------------------------------------------------------------------ */
/* Holistic top: journey strip, anchors line, still-to-book, budget   */
/* ------------------------------------------------------------------ */

function JourneyStrip({
  trip,
  chapters,
  todayId,
  onJumpDay,
}: {
  trip: TripBook;
  chapters: CityChapter[];
  todayId?: string;
  onJumpDay: (dayId: string) => void;
}) {
  if (!chapters.length) return null;
  return (
    <section className="journey" aria-label={t("read.journey")}>
      <div className="journey-strip">
        {chapters.map((chapter, index) => {
          const hotel = hotelForChapter(trip, chapter);
          const range = formatCityRange(chapter.start, chapter.end);
          const current = todayId && chapter.days.some((item) => item.day.id === todayId);
          const target = chapter.days.find((item) => item.day.id === todayId) || chapter.days[0];
          return (
            <div className="journey-leg-wrap" key={chapter.city}>
              {index > 0 ? (
                <span className="journey-arrow" aria-hidden="true">
                  →
                </span>
              ) : null}
              <button
                type="button"
                className={`journey-leg ${cityToneClass(trip, chapter.city)}${current ? " current" : ""}`}
                onClick={() => target && onJumpDay(target.day.id)}
              >
                <b>{chapter.label}</b>
                {range ? <span className="journey-range">{range}</span> : null}
                {hotel ? <span className="journey-hotel">🛏️ {hotel.name}</span> : null}
                <span className="journey-days">
                  {chapter.days.map((item) => (
                    <i key={item.day.id} className={item.day.id === todayId ? "today" : ""}>
                      {item.date ? item.date.getDate() : item.day.label}
                    </i>
                  ))}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function AnchorLine({ trip, onJumpDay }: { trip: TripBook; onJumpDay: (dayId: string) => void }) {
  if (!trip.anchors?.length) return null;
  return (
    <section className="overview-anchors">
      <SecHead title={t("read.anchors")} en={t("read.anchorsEn")} />
      <ol className="anchor-line">
        {trip.anchors.map((anchor, index) => {
          const linked = anchor.dayId && trip.days.some((day) => day.id === anchor.dayId);
          const body = (
            <>
              <span className="anchor-dot" aria-hidden="true">
                {anchor.icon || "•"}
              </span>
              <span className="anchor-text">
                <b>{anchor.label}</b>
                {anchor.detail ? <span>{anchor.detail}</span> : null}
              </span>
              {linked ? (
                <span className="navrow-go" aria-hidden="true">
                  ›
                </span>
              ) : null}
            </>
          );
          return (
            <li key={`${anchor.label}-${index}`}>
              {linked ? (
                <button type="button" className="anchor-row" onClick={() => onJumpDay(anchor.dayId!)}>
                  {body}
                </button>
              ) : (
                <div className="anchor-row">{body}</div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function TodoCards({
  items,
  trip,
  onJumpDay,
  onTrip,
}: {
  items: ToBookItem[];
  trip: TripBook;
  onJumpDay: (dayId: string) => void;
  onTrip?: (next: TripBook) => void;
}) {
  return (
    <div className="todo-cards">
      {items.map((item) => {
        const target = item.entryId
          ? { entryId: item.entryId }
          : item.rideIndex != null
            ? { rideIndex: item.rideIndex }
            : null;
        return (
          <div className="todo-card" key={`${item.dayId}-${item.entryId || item.rideIndex || item.name}`}>
            <button type="button" className="todo-card-main" onClick={() => onJumpDay(item.dayId)}>
              <b>{item.name}</b>
              <span>
                {item.dayLabel}
                {item.price ? ` · ${item.price}` : ""}
              </span>
            </button>
            <BookChip
              status="needed"
              onToggle={
                target && onTrip ? () => onTrip(toggleBookingStatus(trip, item.dayId, target, "needed")) : undefined
              }
            />
          </div>
        );
      })}
    </div>
  );
}

function BudgetBlock({ trip }: { trip: TripBook }) {
  const budget = trip.budget;
  if (!budget) return null;
  const parts = budget.parts || [];
  const shareTotal = parts.reduce((sum, part) => sum + (part.share || 0), 0);
  return (
    <section className="overview-budget">
      <SecHead title={t("read.budget")} en={t("read.budgetEn")} />
      <div className="budget-card">
        <b className="budget-total">{budget.total}</b>
        {budget.note ? <p className="budget-note">{budget.note}</p> : null}
        {parts.length && shareTotal > 0 ? (
          <div className="budget-bar" aria-hidden="true">
            {parts.map((part, index) => (
              <i
                key={`${part.label}-${index}`}
                className={`budget-seg seg-${index % 5}`}
                style={{ width: `${((part.share || 0) / shareTotal) * 100}%` }}
              />
            ))}
          </div>
        ) : null}
        {parts.length ? (
          <ul className="budget-parts">
            {parts.map((part, index) => (
              <li key={`${part.label}-${index}`}>
                <span className="budget-part-label">
                  <i className={`budget-dot seg-${index % 5}`} aria-hidden="true" />
                  {part.label}
                </span>
                {part.amount ? <b>{part.amount}</b> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* Day card: visual header collapsed, curated story expanded          */
/* ------------------------------------------------------------------ */

function RideConnector({ ride }: { ride: Ride }) {
  const bits = [ride.mode, ride.travelMin ? t("read.duration", { mins: ride.travelMin }) : "", ride.price].filter(
    Boolean,
  );
  if (!bits.length) return null;
  return (
    <p className="ride-connector">
      <span aria-hidden="true">↓</span> {bits.join(" · ")}
    </p>
  );
}

function EntryRow({
  item,
  onOpen,
}: {
  item: OverviewEntry;
  onOpen: () => void;
}) {
  const meta = [item.address, item.price, item.hours].filter(Boolean).join(" · ");
  const badge = item.badge && item.badge !== "已訂" && item.badge !== "未訂" ? item.badge : "";
  return (
    <button type="button" className={`ov-entry kind-${item.kind}`} onClick={onOpen}>
      {item.image ? (
        <img className="ov-entry-thumb" src={item.image} alt="" loading="lazy" />
      ) : (
        <span className="ov-entry-thumb ov-entry-icon" aria-hidden="true">
          {KIND_ICON[item.kind]}
        </span>
      )}
      <span className="ov-entry-body">
        <span className="ov-entry-top">
          {item.at ? <b className="ov-entry-time">{item.at}</b> : null}
          {item.slot ? <span className="ov-entry-slot">{item.slot}</span> : null}
          <BookChip status={item.status} />
        </span>
        <span className="ov-entry-name">{item.name}</span>
        {item.context ? <span className="ov-entry-context">{item.context}</span> : null}
        {badge ? <span className="ov-entry-badge">{badge}</span> : null}
        {meta ? <span className="ov-entry-meta">{meta}</span> : null}
      </span>
      <span className="navrow-go" aria-hidden="true">
        ›
      </span>
    </button>
  );
}

function DayCard({
  trip,
  day,
  date,
  isToday,
  open,
  onToggle,
  onDay,
  onEntry,
  onEditDay,
  onMapDay,
  prevDayId,
  nextDayId,
  onJumpDay,
}: {
  trip: TripBook;
  day: TripDay;
  date: Date | null;
  isToday: boolean;
  open: boolean;
  onToggle: () => void;
  onDay: (id: string) => void;
  onEntry?: (dayId: string, entry: DayEntry) => void;
  onEditDay?: (id: string) => void;
  onMapDay?: (id: string) => void;
  prevDayId?: string;
  nextDayId?: string;
  onJumpDay?: (id: string) => void;
}) {
  const entries = dayEntries(day);
  const cities = dayCities(day);
  const cityText = cities.map((city) => cityLabel(city, trip.cityNames)).join(" → ");
  const walk = dayWalkLabel(day, getLocale());
  const hero = dayHeroImage(day, entries);
  const tone = cityToneClass(trip, cities[cities.length - 1] || day.city);
  const dateText = formatDayDate(date, getLocale()) || day.label;
  const chips = entries.filter((item) => item.status);
  const rideByEntry = new Map(day.rides.filter((ride) => ride.entry).map((ride) => [ride.entry, ride]));

  let previousPart: DayPart = "morning";
  const grouped: { part: DayPart; items: OverviewEntry[] }[] = [];
  for (const item of entries) {
    const part = partOf(item.at, previousPart);
    previousPart = part;
    const last = grouped[grouped.length - 1];
    if (last && last.part === part) last.items.push(item);
    else grouped.push({ part, items: [item] });
  }
  const showPartHeads = grouped.length > 1;

  return (
    <section id={`ov-day-${day.id}`} className={`day-card ${tone}${isToday ? " today" : ""}${open ? " open" : ""}`}>
      <button
        type="button"
        className="day-card-head"
        aria-expanded={open}
        aria-label={open ? t("read.collapseDay") : t("read.expandDay")}
        onClick={onToggle}
      >
        <span className="day-card-hero">
          {hero ? <img src={hero} alt="" loading="lazy" /> : <span className="day-card-hero-fallback" aria-hidden="true" />}
          <span className="day-card-hero-shade" aria-hidden="true" />
          <span className="day-card-hero-text">
            <span className="day-card-date">
              {dateText}
              {isToday ? <em>{t("read.today")}</em> : null}
            </span>
            <span className="day-card-title">{day.title}</span>
            <span className="day-card-city">
              {cityText}
              {walk ? ` · 🚶 ${walk}` : ""}
            </span>
          </span>
          <span className="day-card-chev" aria-hidden="true">
            {open ? "▾" : "▸"}
          </span>
        </span>
        {day.summary ? <span className="day-card-summary">{day.summary}</span> : null}
        {!open && entries.length ? (
          <span className="day-card-line">
            {entries.map((item) => (
              <span key={item.id} className="day-card-line-item">
                <i aria-hidden="true">{KIND_ICON[item.kind]}</i>
                {item.at ? `${item.at} ` : ""}
                {item.name}
              </span>
            ))}
          </span>
        ) : null}
      </button>
      {chips.length ? (
        <p className="day-card-chips">
          {chips.map((item) => (
            <span key={item.id} className="day-card-chip">
              {item.name}
              <BookChip status={item.status} />
            </span>
          ))}
        </p>
      ) : null}
      {open ? (
        <div className="day-card-detail">
          {day.leadHtml ? (
            <div className="day-card-lead" dangerouslySetInnerHTML={{ __html: day.leadHtml }} />
          ) : null}
          {grouped.map((group) => (
            <div className="day-part" key={`${group.part}-${group.items[0]?.id}`}>
              {showPartHeads ? <h3 className="day-part-head">{t(PART_KEY[group.part])}</h3> : null}
              {group.items.map((item) => {
                const ride = rideByEntry.get(item.id);
                return (
                  <div key={item.id}>
                    {ride ? <RideConnector ride={ride} /> : null}
                    <EntryRow item={item} onOpen={() => (onEntry ? onEntry(day.id, item.entry) : onDay(day.id))} />
                  </div>
                );
              })}
            </div>
          ))}
          {day.walkHtml ? (
            <div className="day-card-note walk">
              <p className="day-card-note-head">🚶 {t("read.walkTransport")}</p>
              <div dangerouslySetInnerHTML={{ __html: day.walkHtml }} />
            </div>
          ) : null}
          {day.photoHtml ? (
            <div className="day-card-note photo">
              <p className="day-card-note-head">📷 {t("read.photo")}</p>
              <div dangerouslySetInnerHTML={{ __html: day.photoHtml }} />
            </div>
          ) : null}
          <div className="day-card-actions">
            {onEditDay ? (
              <button type="button" className="day-card-action" onClick={() => onEditDay(day.id)}>
                ✏️ {t("read.editDay")}
              </button>
            ) : null}
            {onMapDay ? (
              <button type="button" className="day-card-action" onClick={() => onMapDay(day.id)}>
                🗺️ {t("read.mapDay")}
              </button>
            ) : null}
            <button type="button" className="day-card-action" onClick={() => onDay(day.id)}>
              🧰 {t("read.dayTools")} ›
            </button>
          </div>
          {onJumpDay && (prevDayId || nextDayId) ? (
            <div className="day-card-pager">
              <button
                type="button"
                className="day-card-page"
                disabled={!prevDayId}
                onClick={() => prevDayId && onJumpDay(prevDayId)}
              >
                ‹ {t("read.prevDay")}
              </button>
              <button
                type="button"
                className="day-card-page"
                disabled={!nextDayId}
                onClick={() => nextDayId && onJumpDay(nextDayId)}
              >
                {t("read.nextDay")} ›
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}

/* ------------------------------------------------------------------ */

export function TripOverview({
  trip,
  started,
  onDay,
  onTrip,
  onEntry,
  onEditDay,
  onMapDay,
  openDays: openDaysProp,
  onOpenDays,
  jump,
}: {
  trip: TripBook;
  started?: boolean;
  onDay: (id: string) => void;
  onTrip?: (next: TripBook) => void;
  onEntry?: (dayId: string, entry: DayEntry) => void;
  onEditDay?: (id: string) => void;
  onMapDay?: (id: string) => void;
  /** Lifted by the app shell so expanded days survive tab switches. */
  openDays?: Record<string, boolean>;
  onOpenDays?: (next: Record<string, boolean>) => void;
  /** External request to expand + scroll to a day (search, costs…). */
  jump?: { dayId: string; nonce: number } | null;
}) {
  const chapters = cityChapters(trip);
  const tally = useMemo(() => bookingTally(trip), [trip]);
  const todo = tally.needed;
  const live = started ?? tripHasStarted(trip);
  const today = todayDay(trip);
  const [openTodo, setOpenTodo] = useState(!live);
  const [ownOpenDays, setOwnOpenDays] = useState<Record<string, boolean>>(() =>
    today ? { [today.id]: true } : {},
  );
  const openDays = openDaysProp ?? ownOpenDays;
  const setOpenDays = (next: Record<string, boolean> | ((value: Record<string, boolean>) => Record<string, boolean>)) => {
    const value = typeof next === "function" ? next(openDays) : next;
    if (onOpenDays) onOpenDays(value);
    else setOwnOpenDays(value);
  };
  const dates = dayDates(trip);
  const navRef = useRef<HTMLElement | null>(null);

  const jumpDay = (dayId: string) => {
    setOpenDays((value) => ({ ...value, [dayId]: true }));
    requestAnimationFrame(() => {
      document.getElementById(`ov-day-${dayId}`)?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  };

  useEffect(() => {
    if (jump?.dayId) jumpDay(jump.dayId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [jump?.nonce]);

  const heroImage = trip.days.map((day) => dayHeroImage(day, dayEntries(day))).find(Boolean) || "";

  const todoBlock = todo.length ? (
    <section className="overview-todo">
      <SecHead title={t("read.toBook")} en={t("read.toBookEn")} aside={<span>{todo.length}</span>} />
      {live && !openTodo ? (
        <button type="button" className="todo-chip" aria-expanded={openTodo} onClick={() => setOpenTodo(true)}>
          {t("read.toBookCount", { count: todo.length })}
        </button>
      ) : (
        <TodoCards items={todo} trip={trip} onJumpDay={jumpDay} onTrip={onTrip} />
      )}
    </section>
  ) : null;

  return (
    <section className="screen overview-screen">
      <header className={`overview-hero${heroImage ? " has-image" : ""}`}>
        {heroImage ? <img className="overview-hero-img" src={heroImage} alt="" /> : null}
        <div className="overview-hero-text">
          <p className="eyebrow">{t("read.overviewEn")}</p>
          <h1>{trip.title}</h1>
          {trip.subtitle ? <p className="lede">{trip.subtitle}</p> : null}
          {tally.total ? (
            <p className="booked-line">{t("read.bookedCount", { done: tally.done, total: tally.total })}</p>
          ) : null}
        </div>
      </header>

      <JourneyStrip trip={trip} chapters={chapters} todayId={today?.id} onJumpDay={jumpDay} />
      <AnchorLine trip={trip} onJumpDay={jumpDay} />
      {todoBlock}
      <BudgetBlock trip={trip} />

      {trip.days.length ? (
        <>
          <nav className="ov-jumpnav" ref={navRef} aria-label={t("read.jumpDays")}>
            {chapters.map((chapter) => (
              <button
                key={chapter.city}
                type="button"
                className={`ov-jump-city ${cityToneClass(trip, chapter.city)}`}
                onClick={() => chapter.days[0] && jumpDay(chapter.days[0].day.id)}
              >
                {chapter.label}
              </button>
            ))}
            <span className="ov-jump-sep" aria-hidden="true" />
            {trip.days.map((day, index) => (
              <button
                key={day.id}
                type="button"
                className={`ov-jump-day${today?.id === day.id ? " today" : ""}${openDays[day.id] ? " open" : ""}`}
                onClick={() => jumpDay(day.id)}
              >
                {dates[index] ? dates[index]!.getDate() : day.label}
              </button>
            ))}
          </nav>
          <section className="overview-days">
            <SecHead
              title={t("read.dayCards")}
              en={t("read.dayCardsEn")}
              aside={
                <button
                  type="button"
                  className="ov-expand-all"
                  onClick={() =>
                    setOpenDays(
                      trip.days.every((day) => openDays[day.id])
                        ? {}
                        : Object.fromEntries(trip.days.map((day) => [day.id, true])),
                    )
                  }
                >
                  {trip.days.every((day) => openDays[day.id]) ? t("read.collapseAll") : t("read.expandAll")}
                </button>
              }
            />
            {trip.days.map((day, index) => (
              <DayCard
                key={day.id}
                trip={trip}
                day={day}
                date={dates[index] ?? null}
                isToday={today?.id === day.id}
                open={!!openDays[day.id]}
                onToggle={() => setOpenDays((value) => ({ ...value, [day.id]: !value[day.id] }))}
                onDay={onDay}
                onEntry={onEntry}
                onEditDay={onEditDay}
                onMapDay={onMapDay}
                prevDayId={trip.days[index - 1]?.id}
                nextDayId={trip.days[index + 1]?.id}
                onJumpDay={jumpDay}
              />
            ))}
          </section>
        </>
      ) : null}
    </section>
  );
}
