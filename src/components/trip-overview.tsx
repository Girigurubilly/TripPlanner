import { useMemo, useState } from "react";
import { bookingStatusOf, bookingTally, cityChapters, dayCities, dayWalkLabel, formatCityRange, hotelForChapter, tripHasStarted, type CityChapter, type ToBookItem } from "@/lib/trip-read";
import { cityLabel, dayDates, todayDay, toggleBookingStatus, type DayEntry, type TripBook, type TripDay } from "@/lib/trip";
import { t } from "@/lib/i18n";
import { BookChip, SecHead } from "./trip-chrome";

function ChapterCard({
  chapter,
  trip,
  todayId,
  onDay,
  onTrip,
}: {
  chapter: CityChapter;
  trip: TripBook;
  todayId?: string;
  onDay: (id: string) => void;
  onTrip?: (next: TripBook) => void;
}) {
  const hotel = hotelForChapter(trip, chapter);
  const hotelDayId = hotel
    ? chapter.days.find((item) => item.day.hotels.some((stay) => stay.id === hotel.id))?.day.id
    : undefined;
  const range = formatCityRange(chapter.start, chapter.end);
  const current = todayId && chapter.days.some((item) => item.day.id === todayId);
  return (
    <section className={current ? "chapter-card current" : "chapter-card"}>
      <button type="button" className="chapter-head" onClick={() => onDay((chapter.days.find((item) => item.day.id === todayId) || chapter.days[0]).day.id)}>
        <div>
          <h2>{chapter.label}</h2>
          {range ? <p className="chapter-range">{range}</p> : null}
        </div>
        <span className="navrow-go" aria-hidden="true">
          ›
        </span>
      </button>
      {hotel ? (
        <p className="chapter-hotel">
          {t("read.hotel")} · {hotel.name}
          <BookChip
            status={bookingStatusOf(hotel)}
            onToggle={
              bookingStatusOf(hotel) && hotelDayId && onTrip
                ? () => onTrip(toggleBookingStatus(trip, hotelDayId, { entryId: hotel.id }, bookingStatusOf(hotel)))
                : undefined
            }
          />
        </p>
      ) : null}
      <div className="chapter-days">
        {chapter.days.map((item) => (
          <button
            key={item.day.id}
            type="button"
            className={item.day.id === todayId ? "chapter-day today" : "chapter-day"}
            onClick={() => onDay(item.day.id)}
          >
            <b>{item.date ? item.date.getDate() : item.day.label}</b>
            <span>{item.hint || item.day.title}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

function TodoList({
  items,
  trip,
  onDay,
  onTrip,
}: {
  items: ToBookItem[];
  trip: TripBook;
  onDay: (id: string) => void;
  onTrip?: (next: TripBook) => void;
}) {
  return (
    <ul className="todo-list">
      {items.map((item) => {
        const target = item.entryId
          ? { entryId: item.entryId }
          : item.rideIndex != null
            ? { rideIndex: item.rideIndex }
            : null;
        return (
          <li key={`${item.dayId}-${item.entryId || item.rideIndex || item.name}`}>
            <button type="button" className="todo-row" onClick={() => onDay(item.dayId)}>
              <span>
                <strong>{item.name}</strong>
                <small>
                  {item.dayLabel}
                  {item.price ? ` · ${item.price}` : ""}
                </small>
              </span>
              <BookChip
                status="needed"
                onToggle={
                  target && onTrip
                    ? () => onTrip(toggleBookingStatus(trip, item.dayId, target, "needed"))
                    : undefined
                }
              />
            </button>
          </li>
        );
      })}
    </ul>
  );
}


type OverviewEntry = {
  entry: DayEntry;
  id: string;
  name: string;
  at?: string;
  price?: string;
  status?: "booked" | "needed";
};

/** Day timeline for the overview card: the day's own timeline order when
 *  present, otherwise every entry sorted by its clock. Same entries the
 *  day screen and map render — no parallel data. */
function dayEntries(day: TripDay): OverviewEntry[] {
  const all: OverviewEntry[] = [
    ...day.spots.map((item, index) => ({ entry: { kind: "spot", index } as DayEntry, id: item.id, name: item.name, at: item.at, price: item.price, status: bookingStatusOf(item) })),
    ...day.meals.map((item, index) => ({ entry: { kind: "meal", index } as DayEntry, id: item.id, name: item.name, at: item.at, price: item.price, status: bookingStatusOf(item) })),
    ...day.hotels.map((item, index) => ({ entry: { kind: "hotel", index } as DayEntry, id: item.id, name: item.name, at: item.at, price: item.price, status: bookingStatusOf(item) })),
  ];
  if (day.timeline.length) {
    const byId = new Map(all.map((item) => [item.id, item]));
    const ordered = day.timeline.flatMap((id) => {
      const hit = byId.get(id);
      return hit ? [hit] : [];
    });
    if (ordered.length) return ordered;
  }
  const clock = (at?: string) => {
    const match = (at || "").match(/(\d{1,2}):(\d{2})/);
    return match ? Number(match[1]) * 60 + Number(match[2]) : Number.MAX_SAFE_INTEGER;
  };
  return [...all].sort((a, b) => clock(a.at) - clock(b.at));
}

const KIND_ICON: Record<DayEntry["kind"], string> = { spot: "📷", meal: "🍽️", hotel: "🛏️" };

function DayCard({
  trip,
  day,
  date,
  isToday,
  onDay,
  onEntry,
}: {
  trip: TripBook;
  day: TripDay;
  date: Date | null;
  isToday: boolean;
  onDay: (id: string) => void;
  onEntry?: (dayId: string, entry: DayEntry) => void;
}) {
  const [open, setOpen] = useState(isToday);
  const entries = dayEntries(day);
  const cities = dayCities(day).map((city) => cityLabel(city, trip.cityNames)).join(" → ");
  const walk = dayWalkLabel(day);
  const line = entries
    .map((item) => (item.at ? `${item.at} ${item.name}` : item.name))
    .join(" → ");
  const chips = entries.filter((item) => item.status);
  return (
    <section className={isToday ? "day-card today" : "day-card"}>
      <button
        type="button"
        className="day-card-head"
        aria-expanded={open}
        aria-label={open ? t("read.collapseDay") : t("read.expandDay")}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="day-card-top">
          <b>{day.label}</b>
          <span className="day-card-city">
            {cities}
            {walk ? ` · ${walk}` : ""}
          </span>
        </span>
        <span className="day-card-title">{day.title}</span>
        {day.summary ? <span className="day-card-summary">{day.summary}</span> : null}
        {line ? <span className="day-card-line">{line}</span> : null}
        <span className="day-card-chev" aria-hidden="true">{open ? "▾" : "▸"}</span>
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
          <ul className="day-card-timeline">
            {entries.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  className="day-card-entry"
                  onClick={() => (onEntry ? onEntry(day.id, item.entry) : onDay(day.id))}
                >
                  <span aria-hidden="true">{KIND_ICON[item.entry.kind]}</span>
                  {item.at ? <b>{item.at}</b> : null}
                  <span className="day-card-entry-name">{item.name}</span>
                  {item.price ? <small>{item.price}</small> : null}
                  <BookChip status={item.status} />
                  <span className="navrow-go" aria-hidden="true">›</span>
                </button>
              </li>
            ))}
          </ul>
          {day.photoHtml ? (
            <div className="day-card-photo">
              <p className="day-card-photo-head">📷 {t("read.photo")}</p>
              <div dangerouslySetInnerHTML={{ __html: day.photoHtml }} />
            </div>
          ) : null}
          <button type="button" className="day-card-view" onClick={() => onDay(day.id)}>
            {t("read.viewDay")}
            {date ? ` · ${day.label}` : ""} ›
          </button>
        </div>
      ) : null}
    </section>
  );
}

function AnchorBlock({ trip, onDay }: { trip: TripBook; onDay: (id: string) => void }) {
  if (!trip.anchors?.length) return null;
  return (
    <section className="overview-anchors">
      <SecHead title={t("read.anchors")} en={t("read.anchorsEn")} />
      <div className="anchor-grid">
        {trip.anchors.map((anchor, index) => {
          const linked = anchor.dayId && trip.days.some((day) => day.id === anchor.dayId);
          const body = (
            <>
              <b>{anchor.icon ? `${anchor.icon} ` : ""}{anchor.label}</b>
              {anchor.detail ? <span>{anchor.detail}</span> : null}
            </>
          );
          return linked ? (
            <button key={`${anchor.label}-${index}`} type="button" className="anchor-card" onClick={() => onDay(anchor.dayId!)}>
              {body}
            </button>
          ) : (
            <div key={`${anchor.label}-${index}`} className="anchor-card">{body}</div>
          );
        })}
      </div>
    </section>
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
              <i key={`${part.label}-${index}`} className={`budget-seg seg-${index % 5}`} style={{ width: `${((part.share || 0) / shareTotal) * 100}%` }} />
            ))}
          </div>
        ) : null}
        {parts.length ? (
          <ul className="budget-parts">
            {parts.map((part, index) => (
              <li key={`${part.label}-${index}`}>
                <span>{part.label}</span>
                {part.amount ? <b>{part.amount}</b> : null}
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  );
}

export function TripOverview({
  trip,
  started,
  onDay,
  onTrip,
  onEntry,
}: {
  trip: TripBook;
  started?: boolean;
  onDay: (id: string) => void;
  onTrip?: (next: TripBook) => void;
  onEntry?: (dayId: string, entry: DayEntry) => void;
}) {
  const chapters = cityChapters(trip);
  const tally = useMemo(() => bookingTally(trip), [trip]);
  const todo = tally.needed;
  const live = started ?? tripHasStarted(trip);
  const today = todayDay(trip);
  const [openTodo, setOpenTodo] = useState(!live);
  const leadCity = today ? dayCities(today).at(-1) : "";
  const ordered = today
    ? [...chapters.filter((chapter) => chapter.city === leadCity || (!leadCity && chapter.days.some((item) => item.day.id === today.id))), ...chapters.filter((chapter) => chapter.city !== leadCity && !( !leadCity && chapter.days.some((item) => item.day.id === today.id)))]
    : chapters;

  const todoBlock =
    todo.length && !live ? (
      <section className="overview-todo">
        <SecHead title={t("read.toBook")} en={t("read.toBookEn")} aside={<span>{todo.length}</span>} />
        <TodoList items={todo} trip={trip} onDay={onDay} onTrip={onTrip} />
      </section>
    ) : todo.length && live ? (
      <section className="overview-todo compact">
        <button type="button" className="todo-chip" aria-expanded={openTodo} onClick={() => setOpenTodo((value) => !value)}>
          {t("read.toBookCount", { count: todo.length })}
        </button>
        {openTodo ? <TodoList items={todo} trip={trip} onDay={onDay} onTrip={onTrip} /> : null}
      </section>
    ) : null;

  const chapterBlock = (
    <>
      <SecHead title={t("read.chapters")} en={t("read.chaptersEn")} />
      <div className="chapter-list">
        {ordered.map((chapter) => (
          <ChapterCard key={chapter.city} chapter={chapter} trip={trip} todayId={today?.id} onDay={onDay} onTrip={onTrip} />
        ))}
      </div>
    </>
  );

  const dates = dayDates(trip);
  const dayCards = trip.days.length ? (
    <section className="overview-days">
      <SecHead title={t("read.dayCards")} en={t("read.dayCardsEn")} aside={<span>{trip.days.length}</span>} />
      {trip.days.map((day, index) => (
        <DayCard
          key={day.id}
          trip={trip}
          day={day}
          date={dates[index] ?? null}
          isToday={today?.id === day.id}
          onDay={onDay}
          onEntry={onEntry}
        />
      ))}
    </section>
  ) : null;

  return (
    <section className="screen overview-screen">
      <header className="overview-hero">
        <p className="eyebrow">{t("read.overviewEn")}</p>
        <h1>{trip.title}</h1>
        {trip.subtitle ? <p className="lede">{trip.subtitle}</p> : null}
      </header>
      {tally.total ? (
        <p className="booked-line">{t("read.bookedCount", { done: tally.done, total: tally.total })}</p>
      ) : null}
      <AnchorBlock trip={trip} onDay={onDay} />
      {todoBlock}
      {chapterBlock}
      <BudgetBlock trip={trip} />
      {dayCards}
    </section>
  );
}
