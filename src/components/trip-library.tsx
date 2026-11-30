import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Download, Search, Trash2 } from "lucide-react";
import {
  cityLabel,
  dayDates,
  downloadTrip,
  timingLabel,
  tripStats,
  tripTiming,
  type TripBook,
  type TripTiming,
} from "@/lib/trip";
import { t, type MessageKey } from "@/lib/i18n";

export type TripGroup = "now" | "soon" | "done" | "undated";

type Progress = { done: number; total: number };

const GROUPS: { id: TripGroup; title: MessageKey; en: MessageKey }[] = [
  { id: "now", title: "lib.shelf.now", en: "lib.shelf.nowEn" },
  { id: "soon", title: "lib.shelf.soon", en: "lib.shelf.soonEn" },
  { id: "done", title: "lib.shelf.done", en: "lib.shelf.doneEn" },
  { id: "undated", title: "lib.shelf.undated", en: "lib.shelf.undatedEn" },
];

const FILTERS: { id: "all" | TripGroup; label: MessageKey; tone?: string }[] = [
  { id: "all", label: "lib.filter.all" },
  { id: "now", label: "lib.filter.now", tone: "var(--accent)" },
  { id: "soon", label: "lib.filter.soon", tone: "var(--navy)" },
  { id: "done", label: "lib.filter.done", tone: "var(--muted)" },
];

const COVER_TONES = ["#1e3a5f", "#1e6f6f", "#b3541e", "#2b2620", "#5c3a1e", "#3d4f2f", "#6b2d3c", "#334155"] as const;

export function coverOf(trip: TripBook): string {
  for (const day of trip.days) {
    const image = day.images?.find((item) => item.src);
    if (image) return image.src;
  }
  return "";
}

export function tripSpan(trip: TripBook): string {
  const dates = dayDates(trip).filter((date): date is Date => date instanceof Date);
  if (!dates.length) return "";
  const fmt = (date: Date) => `${date.getMonth() + 1}/${date.getDate()}`;
  const first = dates[0];
  const last = dates[dates.length - 1];
  return first.getTime() === last.getTime()
    ? `${first.getFullYear()} · ${fmt(first)}`
    : `${first.getFullYear()} · ${fmt(first)} – ${fmt(last)}`;
}

export function tripGroup(trip: TripBook, now = new Date()): TripGroup {
  const timing = tripTiming(trip, now);
  if (timing?.kind === "now") return "now";
  if (timing?.kind === "soon") return "soon";
  if (timing?.kind === "done") return "done";
  return "undated";
}

function tripCities(trip: TripBook): string[] {
  return [...new Set(trip.days.map((day) => day.city).filter(Boolean))];
}

function cityLine(trip: TripBook): string {
  return tripCities(trip)
    .map((city) => cityLabel(city, trip.cityNames))
    .join(" · ");
}

function coverTone(id: string): string {
  return COVER_TONES[toneIndex(id)];
}

function toneIndex(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return hash % COVER_TONES.length;
}

function coverTonesFor(ids: string[]): string[] {
  const tones: string[] = [];
  for (const id of ids) {
    let index = toneIndex(id);
    if (tones.length && COVER_TONES[index] === tones[tones.length - 1]) {
      index = (index + 1) % COVER_TONES.length;
    }
    tones.push(COVER_TONES[index]);
  }
  return tones;
}

function searchText(trip: TripBook): string {
  const cities = tripCities(trip).map((city) => cityLabel(city, trip.cityNames));
  const days = trip.days.flatMap((day) => [day.title, day.label, day.city]);
  return [trip.title, trip.subtitle, trip.tagline, tripSpan(trip), tripStats(trip), ...cities, ...days]
    .join(" ")
    .toLowerCase();
}

function tripBlurb(trip: TripBook): string {
  return [cityLine(trip), tripSpan(trip), trip.subtitle].filter(Boolean).join(" · ");
}

function featuredTrips(trips: TripBook[]): TripBook[] {
  const live = trips.filter((trip) => {
    const kind = tripTiming(trip)?.kind;
    return kind === "now" || kind === "soon";
  });
  return live.length ? live : trips.slice(0, 6);
}

function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(
    () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onChange = () => setReduce(media.matches);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);
  return reduce;
}

export function TripLibrary({
  trips,
  onOpen,
  onDelete,
  onPick,
  progressOf,
}: {
  trips: TripBook[];
  onOpen: (trip: TripBook) => void;
  onDelete: (trip: TripBook) => void;
  onPick?: (trip: TripBook) => void;
  progressOf: (trip: TripBook) => Progress;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | TripGroup>("all");
  const searching = query.trim().length > 0;
  const q = query.trim().toLowerCase();
  const matches = useMemo(
    () => (q ? trips.filter((trip) => searchText(trip).includes(q)) : trips),
    [trips, q],
  );
  const featured = useMemo(() => featuredTrips(trips), [trips]);
  const grouped = useMemo(() => {
    const buckets: Record<TripGroup, TripBook[]> = { now: [], soon: [], done: [], undated: [] };
    for (const trip of trips) buckets[tripGroup(trip)].push(trip);
    return buckets;
  }, [trips]);
  const showHero = !searching && filter === "all" && featured.length > 0;
  const visibleGroups = GROUPS.filter((group) => {
    if (filter !== "all" && group.id !== filter) return false;
    return grouped[group.id].length > 0;
  });

  return (
    <section className="lib-browse">
      <div className="lib-head">
        <h1>{t("lib.title")}</h1>
        <p className="muted">{t("lib.reupload")}筆記保留。</p>
      </div>
      <div className="lib-toolbar">
        <label className="lib-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("lib.search")}
            aria-label={t("lib.searchLabel")}
            autoComplete="off"
          />
        </label>
        <div className="lib-filters" role="group" aria-label={t("lib.filters")}>
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              className="lib-filter"
              aria-pressed={filter === item.id}
              onClick={() => setFilter(item.id)}
            >
              {item.tone ? <span className="lib-filter-dot" style={{ background: item.tone }} /> : null}
              {t(item.label)}
            </button>
          ))}
        </div>
      </div>

      {showHero ? <FeaturedHero trips={featured} onOpen={onOpen} /> : null}

      {searching ? (
        <div className="lib-results">
          <h2>{t("lib.results")}</h2>
          {matches.length ? (
            <div className="trip-grid">
              {matches.map((trip) => (
                <LibraryCard
                  key={trip.id}
                  trip={trip}
                  progress={progressOf(trip)}
                  onOpen={() => onOpen(trip)}
                  onDelete={() => onDelete(trip)}
                  onPick={onPick ? () => onPick(trip) : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="lib-results-empty">
              <p className="lib-results-title">{t("lib.resultsEmpty")}</p>
              <p>{t("lib.resultsEmptyHint")}</p>
            </div>
          )}
        </div>
      ) : (
        <div className="lib-shelves">
          {visibleGroups.map((group) => (
            <CoverShelf
              key={group.id}
              group={group.id}
              title={t(group.title)}
              english={t(group.en)}
              trips={grouped[group.id]}
              onOpen={onOpen}
              onDelete={onDelete}
              onPick={onPick}
              progressOf={progressOf}
            />
          ))}
        </div>
      )}
    </section>
  );
}

function FeaturedHero({ trips, onOpen }: { trips: TripBook[]; onOpen: (trip: TripBook) => void }) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);
  const reduce = usePrefersReducedMotion();
  const timer = useRef<number | undefined>(undefined);

  const go = useCallback(
    (next: number, smooth = true) => {
      const track = trackRef.current;
      if (!track || !trips.length) return;
      const i = ((next % trips.length) + trips.length) % trips.length;
      const slide = track.children[i] as HTMLElement | undefined;
      if (!slide) return;
      track.scrollTo({
        left: slide.offsetLeft - track.offsetLeft,
        behavior: smooth && !reduce ? "smooth" : "auto",
      });
      setIndex(i);
    },
    [trips.length, reduce],
  );

  const restart = useCallback(() => {
    window.clearInterval(timer.current);
    if (reduce || trips.length < 2) return;
    timer.current = window.setInterval(() => {
      if (document.hidden) return;
      setIndex((current) => {
        const next = (current + 1) % trips.length;
        const track = trackRef.current;
        const slide = track?.children[next] as HTMLElement | undefined;
        if (track && slide) {
          track.scrollTo({ left: slide.offsetLeft - track.offsetLeft, behavior: reduce ? "auto" : "smooth" });
        }
        return next;
      });
    }, 5000);
  }, [reduce, trips.length]);

  useEffect(() => {
    restart();
    return () => window.clearInterval(timer.current);
  }, [restart]);

  const tones = coverTonesFor(trips.map((item) => item.id));

  return (
    <section className="lib-hero" aria-label={t("lib.featured")}>
      <div className="lib-hero-head">
        <h2>{t("lib.featured")}</h2>
        <span className="lib-hero-hint">{t("lib.featuredHint")}</span>
      </div>
      <div className="lib-hero-viewport">
        <div
          className="lib-hero-track"
          ref={trackRef}
          onScroll={() => {
            const track = trackRef.current;
            if (!track) return;
            const mid = track.scrollLeft + track.clientWidth / 2;
            let best = 0;
            let distance = Infinity;
            for (let i = 0; i < track.children.length; i++) {
              const slide = track.children[i] as HTMLElement;
              const center = slide.offsetLeft - track.offsetLeft + slide.clientWidth / 2;
              if (Math.abs(center - mid) < distance) {
                distance = Math.abs(center - mid);
                best = i;
              }
            }
            setIndex((current) => (current === best ? current : best));
          }}
          onPointerDown={() => window.clearInterval(timer.current)}
          onPointerUp={restart}
        >
          {trips.map((trip, i) => {
            const cover = coverOf(trip);
            const timing = timingLabel(tripTiming(trip));
            return (
              <button
                key={trip.id}
                type="button"
                className="lib-hero-slide"
                style={cover ? undefined : { background: tones[i] }}
                aria-label={`${t("lib.open")}：${trip.title}`}
                onClick={() => onOpen(trip)}
              >
                {cover ? <img className="lib-hero-bg" src={cover} alt="" /> : null}
                <span className="lib-hero-scrim" aria-hidden="true" />
                <span className="lib-hero-body">
                  {timing ? <span className="lib-hero-vol">{timing}</span> : null}
                  <strong>{trip.title}</strong>
                  <small>{tripBlurb(trip)}</small>
                  <span className="lib-hero-open">
                    {t("lib.openThis")}
                    <ChevronRight size={15} aria-hidden="true" />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
      {trips.length > 1 ? (
        <div className="lib-hero-nav">
          <button className="lib-nav-btn" type="button" aria-label={t("lib.heroPrev")} onClick={() => { go(index - 1); restart(); }}>
            <ChevronLeft size={16} aria-hidden="true" />
          </button>
          <div className="lib-hero-dots">
            {trips.map((trip, i) => (
              <button
                key={trip.id}
                type="button"
                className={i === index ? "on" : ""}
                aria-label={`${t("lib.featured")} ${i + 1}`}
                aria-current={i === index ? "true" : undefined}
                onClick={() => { go(i); restart(); }}
              />
            ))}
          </div>
          <button className="lib-nav-btn" type="button" aria-label={t("lib.heroNext")} onClick={() => { go(index + 1); restart(); }}>
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </section>
  );
}

function CoverShelf({
  group,
  title,
  english,
  trips,
  onOpen,
  onDelete,
  onPick,
  progressOf,
}: {
  group: TripGroup;
  title: string;
  english: string;
  trips: TripBook[];
  onOpen: (trip: TripBook) => void;
  onDelete: (trip: TripBook) => void;
  onPick?: (trip: TripBook) => void;
  progressOf: (trip: TripBook) => Progress;
}) {
  const flowRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const activeRef = useRef(0);
  const reduce = usePrefersReducedMotion();
  const raf = useRef(0);
  const trip = trips[active] || trips[0];

  const paint = useCallback(() => {
    const flow = flowRef.current;
    if (!flow) return;
    const mid = flow.scrollLeft + flow.clientWidth / 2;
    let best = 0;
    let distance = Infinity;
    for (let i = 0; i < flow.children.length; i++) {
      const card = flow.children[i] as HTMLElement;
      const center = card.offsetLeft + card.clientWidth / 2;
      const cl = Math.max(-2.6, Math.min(2.6, (center - mid) / card.clientWidth));
      const inner = card.firstElementChild as HTMLElement | null;
      if (inner) {
        if (reduce) {
          inner.style.transform = "none";
          inner.style.filter = "none";
          inner.style.opacity = "1";
        } else {
          const abs = Math.min(Math.abs(cl), 2.6);
          inner.style.transform = `rotateY(${(cl * -34).toFixed(1)}deg) translateZ(${(150 - abs * 62).toFixed(0)}px) scale(${(1 - abs * 0.09).toFixed(3)})`;
          inner.style.filter = `brightness(${(1 - abs * 0.16).toFixed(2)})`;
          inner.style.opacity = String(1 - abs * 0.13);
        }
      }
      if (Math.abs(center - mid) < distance) {
        distance = Math.abs(center - mid);
        best = i;
      }
    }
    if (best !== activeRef.current) {
      activeRef.current = best;
      setActive(best);
    }
  }, [reduce, trips.length]);

  const center = useCallback(
    (i: number, smooth: boolean) => {
      const flow = flowRef.current;
      const card = flow?.children[i] as HTMLElement | undefined;
      if (!flow || !card) return;
      const left = card.offsetLeft - flow.clientWidth / 2 + card.clientWidth / 2;
      flow.scrollTo({ left, behavior: smooth && !reduce ? "smooth" : "auto" });
      activeRef.current = i;
      setActive(i);
      window.setTimeout(paint, smooth && !reduce ? 380 : 30);
    },
    [paint, reduce],
  );

  useEffect(() => {
    const flow = flowRef.current;
    if (!flow) return;
    const onScroll = () => {
      if (raf.current) return;
      raf.current = requestAnimationFrame(() => {
        raf.current = 0;
        paint();
      });
    };
    flow.addEventListener("scroll", onScroll, { passive: true });
    const observer = new ResizeObserver(() => paint());
    observer.observe(flow);
    center(0, false);
    const kick = window.setTimeout(() => center(0, false), 60);
    return () => {
      flow.removeEventListener("scroll", onScroll);
      observer.disconnect();
      window.clearTimeout(kick);
      if (raf.current) cancelAnimationFrame(raf.current);
    };
  }, [center, paint, trips.length]);

  if (!trip) return null;
  const progress = progressOf(trip);
  const tones = coverTonesFor(trips.map((item) => item.id));

  return (
    <section className="lib-shelf" data-group={group}>
      <div className="lib-shelf-head">
        <h2>{title}</h2>
        <span className="lib-shelf-en">{english}</span>
        <span className="lib-shelf-line" />
        <span className="lib-shelf-count"><b>{t("lib.count", { count: trips.length })}</b></span>
      </div>
      <div className="lib-flow-wrap">
        <div className="lib-flow" ref={flowRef} role="list" aria-label={t("lib.flowLabel", { title })}>
          {trips.map((item, i) => (
            <button
              key={item.id}
              type="button"
              className={i === active ? "lib-book active" : "lib-book"}
              role="listitem"
              aria-current={i === active ? "true" : undefined}
              aria-label={item.title}
              onClick={() => (i === active ? onOpen(item) : center(i, true))}
            >
              <span className="lib-cover3d">
                <TripCover trip={item} tone={tones[i]} />
              </span>
              <span className="lib-under">
                <b>{item.title}</b>
                <br />
                {timingLabel(tripTiming(item)) || cityLine(item) || t("lib.tapOpen")}
              </span>
            </button>
          ))}
        </div>
        {trips.length > 1 ? (
          <>
            <button className="lib-flow-nav prev" type="button" aria-label={t("lib.flowPrev")} onClick={() => center(Math.max(0, active - 1), true)}>
              <ChevronLeft size={15} aria-hidden="true" />
            </button>
            <button className="lib-flow-nav next" type="button" aria-label={t("lib.flowNext")} onClick={() => center(Math.min(trips.length - 1, active + 1), true)}>
              <ChevronRight size={15} aria-hidden="true" />
            </button>
          </>
        ) : null}
      </div>
      <div className="lib-shelf-base" aria-hidden="true" />
      <DetailPanel trip={trip} progress={progress} onOpen={() => onOpen(trip)} onDelete={() => onDelete(trip)} onPick={onPick ? () => onPick(trip) : undefined} />
    </section>
  );
}

function stampLabel(trip: TripBook): string {
  const group = tripGroup(trip);
  if (group === "now") return t("lib.filter.now");
  if (group === "soon") return t("lib.filter.soon");
  if (group === "done") return t("lib.filter.done");
  return "";
}

function TripCover({ trip, tone }: { trip: TripBook; tone?: string }) {
  const cover = coverOf(trip);
  const stamp = stampLabel(trip);
  const titleClass = trip.title.length >= 10 ? "lib-cover-title small" : "lib-cover-title";
  return (
    <span className="lib-cover" style={{ background: tone || coverTone(trip.id) }}>
      {cover ? (
        <>
          <img className="lib-cover-photo" src={cover} alt="" />
          <span className="lib-cover-scrim" aria-hidden="true" />
        </>
      ) : null}
      {stamp ? <span className="lib-cover-stamp">{stamp}</span> : null}
      <span className="lib-cover-inner">
        <span className="lib-cover-kicker">{cityLine(trip) || t("lib.title")}</span>
        <span className={titleClass}>{trip.title}</span>
        {tripSpan(trip) ? <span className="lib-cover-vol">{tripSpan(trip)}</span> : null}
      </span>
    </span>
  );
}

function DetailPanel({
  trip,
  progress,
  onOpen,
  onDelete,
  onPick,
}: {
  trip: TripBook;
  progress: Progress;
  onOpen: () => void;
  onDelete: () => void;
  onPick?: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  useEffect(() => setConfirm(false), [trip.id]);
  const cities = tripCities(trip);
  return (
    <div className="lib-detail">
      <div className="lib-detail-main">
        <h3>{trip.title}</h3>
        {tripBlurb(trip) ? <p className="lib-detail-en">{tripBlurb(trip)}</p> : null}
        {trip.subtitle && tripBlurb(trip).indexOf(trip.subtitle) < 0 ? <p>{trip.subtitle}</p> : null}
        <div className="lib-detail-meta">
          {timingLabel(tripTiming(trip)) ? <span className="lib-tag ready">{timingLabel(tripTiming(trip))}</span> : null}
          {cities.map((city) => (
            <span className="lib-tag" key={city}>
              {cityLabel(city, trip.cityNames)}
            </span>
          ))}
          {progress.total ? <span className="lib-tag">{t("lib.booked", { done: progress.done, total: progress.total })}</span> : null}
        </div>
        {confirm ? (
          <div className="confirm-row">
            <span>{t("lib.deleteConfirm")}</span>
            <button className="btn danger" type="button" onClick={onDelete}>
              {t("lib.delete")}
            </button>
            <button className="btn ghost" type="button" onClick={() => setConfirm(false)}>
              {t("lib.cancel")}
            </button>
          </div>
        ) : (
          <div className="lib-detail-tools">
            <button className="icon-btn" type="button" aria-label={t("lib.save")} onClick={() => void downloadTrip(trip)}>
              <Download size={18} aria-hidden="true" />
            </button>
            <button className="icon-btn" type="button" aria-label={t("lib.delete")} onClick={() => setConfirm(true)}>
              <Trash2 size={18} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      <div className="lib-detail-actions">
        {onPick ? (
          <button className="btn primary" type="button" onClick={onPick}>
            {t("lib.pick")}
          </button>
        ) : null}
        <button className="btn primary lib-detail-open" type="button" onClick={onOpen}>
          {t("lib.openThis")}
          <ChevronRight size={15} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

export function LibraryCard({
  trip,
  progress,
  onOpen,
  onDelete,
  onPick,
}: {
  trip: TripBook;
  progress: Progress;
  onOpen: () => void;
  onDelete: () => void;
  onPick?: () => void;
}) {
  const [confirm, setConfirm] = useState(false);
  const cover = coverOf(trip);
  const cities = tripCities(trip);
  return (
    <article className="trip-tile">
      <button className="trip-open" type="button" onClick={onOpen}>
        {cover ? <img className="trip-cover" src={cover} alt="" /> : <span className="trip-cover empty-cover" style={{ background: coverTone(trip.id) }} />}
        <span className="trip-copy">
          <strong>
            {trip.title}
            <span className="tile-go">{t("lib.open")}</span>
          </strong>
          {trip.subtitle ? <span className="muted">{trip.subtitle}</span> : null}
          {cities.length ? (
            <span className="chips">
              {cities.map((city) => (
                <span className={`chip city-${city}`} key={city}>
                  {cityLabel(city, trip.cityNames)}
                </span>
              ))}
            </span>
          ) : null}
          <span className="muted">{tripStats(trip)}</span>
          {onPick && tripSpan(trip) ? <span className="muted">{tripSpan(trip)}</span> : null}
          {timingLabel(tripTiming(trip)) ? <span className="when">{timingLabel(tripTiming(trip))}</span> : null}
          {progress.total ? <span className="muted">{t("lib.booked", { done: progress.done, total: progress.total })}</span> : null}
        </span>
      </button>
      <div className="tile-actions">
        {onPick ? (
          <button className="btn primary" type="button" onClick={onPick}>
            {t("lib.pick")}
          </button>
        ) : null}
        <button className="icon-btn" type="button" aria-label={t("lib.save")} onClick={() => void downloadTrip(trip)}>
          <Download size={18} aria-hidden="true" />
        </button>
        <button className="icon-btn" type="button" aria-label={t("lib.delete")} onClick={() => setConfirm(true)}>
          <Trash2 size={18} aria-hidden="true" />
        </button>
      </div>
      {confirm ? (
        <div className="confirm-row">
          <span>{t("lib.deleteConfirm")}</span>
          <button className="btn danger" type="button" onClick={onDelete}>
            {t("lib.delete")}
          </button>
          <button className="btn ghost" type="button" onClick={() => setConfirm(false)}>
            {t("lib.cancel")}
          </button>
        </div>
      ) : null}
    </article>
  );
}
