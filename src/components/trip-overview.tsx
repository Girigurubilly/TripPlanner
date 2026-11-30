import { useMemo, useState } from "react";
import { bookingStatusOf, bookingTally, cityChapters, dayCities, formatCityRange, hotelForChapter, tripHasStarted, type CityChapter, type ToBookItem } from "@/lib/trip-read";
import { todayDay, toggleBookingStatus, type TripBook } from "@/lib/trip";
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

export function TripOverview({
  trip,
  started,
  onDay,
  onTrip,
}: {
  trip: TripBook;
  started?: boolean;
  onDay: (id: string) => void;
  onTrip?: (next: TripBook) => void;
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
      {live ? (
        <>
          {todoBlock}
          {chapterBlock}
        </>
      ) : (
        <>
          {todoBlock}
          {chapterBlock}
        </>
      )}
    </section>
  );
}
