import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cityChapters, formatCityRange, type CityChapter } from "@/lib/trip-read";
import type { TripBook } from "@/lib/trip";
import { t } from "@/lib/i18n";

export function TripDayNav({
  trip,
  dayId,
  onDay,
}: {
  trip: TripBook;
  dayId: string;
  onDay: (id: string) => void;
}) {
  const chapters = useMemo(() => cityChapters(trip), [trip]);
  const current = trip.days.find((day) => day.id === dayId) || trip.days[0];
  const membership = chapters.filter((chapter) => chapter.days.some((item) => item.day.id === current?.id));
  const firstCity = membership.at(-1)?.city || membership[0]?.city || chapters[0]?.city || "";
  const [city, setCity] = useState(firstCity);
  const activeChapter = chapters.find((chapter) => chapter.city === city) || chapters.find((chapter) => chapter.days.some((item) => item.day.id === current?.id)) || chapters[0];
  const chipRef = useRef<HTMLButtonElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const pillsRef = useRef<HTMLDivElement>(null);
  const [pillFade, setPillFade] = useState({ left: false, right: false });

  useEffect(() => {
    const still = chapters.find((chapter) => chapter.city === city)?.days.some((item) => item.day.id === dayId);
    if (still) return;
    const next = chapters.find((chapter) => chapter.days.some((item) => item.day.id === dayId));
    if (next) setCity(next.city);
  }, [dayId, city, chapters]);

  useEffect(() => {
    const strip = chipRef.current?.parentElement;
    const chip = chipRef.current;
    if (!strip || !chip) return;
    strip.scrollTo({ left: chip.offsetLeft - strip.clientWidth / 2 + chip.clientWidth / 2 });
  }, [dayId, activeChapter?.city]);

  useEffect(() => {
    const el = pillsRef.current;
    if (!el) return;
    const sync = () => {
      const max = el.scrollWidth - el.clientWidth;
      setPillFade({
        left: el.scrollLeft > 2,
        right: max > 2 && el.scrollLeft < max - 2,
      });
    };
    sync();
    const frame = window.requestAnimationFrame(sync);
    el.addEventListener("scroll", sync, { passive: true });
    window.addEventListener("resize", sync);
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(sync) : null;
    ro?.observe(el);
    return () => {
      window.cancelAnimationFrame(frame);
      el.removeEventListener("scroll", sync);
      window.removeEventListener("resize", sync);
      ro?.disconnect();
    };
  }, [dayId, activeChapter?.city, activeChapter?.days.length]);

  useLayoutEffect(() => {
    const el = navRef.current;
    if (!el) return;
    const sync = () => {
      if (el.closest(".day-sticky-stack")) return;
      const bottom = Math.round(el.getBoundingClientRect().bottom);
      document.documentElement.style.setProperty("--city-nav-bottom", `${bottom}px`);
    };
    sync();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(sync) : null;
    ro?.observe(el);
    window.addEventListener("resize", sync);
    window.addEventListener("scroll", sync, { passive: true });
    return () => {
      ro?.disconnect();
      window.removeEventListener("resize", sync);
      window.removeEventListener("scroll", sync);
    };
  }, [dayId, activeChapter?.city]);

  if (!chapters.length || !current || !activeChapter) return null;

  const selectCity = (chapter: CityChapter) => {
    setCity(chapter.city);
    const same = chapter.days.find((item) => item.day.id === current.id);
    onDay((same || chapter.days[0]).day.id);
  };

  return (
    <nav className="city-nav" ref={navRef} aria-label={t("read.dayNav")}>
      <div className="city-segs" role="list" aria-label={t("read.cities")}>
        {chapters.map((chapter) => {
          const on = chapter.city === activeChapter.city;
          const range = formatCityRange(chapter.start, chapter.end);
          return (
            <button
              key={chapter.city}
              type="button"
              role="listitem"
              className={on ? "city-seg on" : "city-seg"}
              aria-current={on ? "true" : undefined}
              onClick={() => selectCity(chapter)}
            >
              <b>{chapter.label}</b>
              {range ? <small>{range}</small> : null}
            </button>
          );
        })}
      </div>
      <div
        className={["date-pills", pillFade.left ? "fade-left" : "", pillFade.right ? "fade-right" : ""].filter(Boolean).join(" ")}
        role="list"
        aria-label={t("read.days")}
        ref={pillsRef}
      >
        {activeChapter.days.map((item) => {
          const on = item.day.id === current.id;
          const num = item.date ? String(item.date.getDate()) : item.day.label;
          return (
            <button
              key={`${activeChapter.city}-${item.day.id}`}
              type="button"
              role="listitem"
              ref={on ? chipRef : undefined}
              className={on ? "date-pill on" : "date-pill"}
              aria-current={on ? "date" : undefined}
              onClick={() => onDay(item.day.id)}
            >
              <b>{num}</b>
              {item.hint ? <small>{item.hint}</small> : null}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
