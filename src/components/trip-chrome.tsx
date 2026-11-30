import type { ReactNode } from "react";
import { t } from "@/lib/i18n";
import type { BookingStatus, TripCallout } from "@/lib/trip";
import { noticeSupplement } from "@/lib/trip-read";

/** Shared shelf-style section head: title, small English sublabel, hairline. */
export function SecHead({
  title,
  en,
  aside,
  as = "h2",
}: {
  title: string;
  en?: string;
  aside?: ReactNode;
  as?: "h1" | "h2" | "h3";
}) {
  const Tag = as;
  return (
    <div className={as === "h1" ? "sec-head sec-head-lg" : "sec-head"}>
      <Tag>{title}</Tag>
      {en ? <span className="sec-en">{en}</span> : null}
      <span className="sec-line" aria-hidden="true" />
      {aside ? <span className="sec-aside">{aside}</span> : null}
    </div>
  );
}

export function BookChip({ status, onToggle }: { status?: BookingStatus; onToggle?: () => void }) {
  if (!status) return null;
  const label = status === "booked" ? t("read.booked") : t("read.needed");
  const className = status === "booked" ? "book-chip booked" : "book-chip needed";
  if (!onToggle) {
    return <span className={className}>{label}</span>;
  }
  const action = status === "booked" ? t("read.markNeeded") : t("read.markBooked");
  return (
    <button
      type="button"
      className={className}
      aria-pressed={status === "booked"}
      aria-label={action}
      title={action}
      onClick={(event) => {
        event.preventDefault();
        event.stopPropagation();
        onToggle();
      }}
      onPointerDown={(event) => event.stopPropagation()}
    >
      {label}
    </button>
  );
}

const KEEP_TERM = /走廊|烏菲茲|Uffizi|17:30|16:30|15:45|14:00|10:15|08:15|Santa Croce|聖十字聖殿/g;

/** Keep travel keywords from splitting mid-word or mid-time. */
export function KeepTerms({ text }: { text: string }) {
  const parts: ReactNode[] = [];
  let last = 0;
  const re = new RegExp(KEEP_TERM.source, "g");
  let match: RegExpExecArray | null;
  while ((match = re.exec(text))) {
    if (match.index > last) parts.push(text.slice(last, match.index));
    parts.push(
      <span className="term-nowrap" key={`${match[0]}-${match.index}`}>
        {match[0]}
      </span>,
    );
    last = match.index + match[0].length;
  }
  if (last < text.length) parts.push(text.slice(last));
  return <>{parts}</>;
}

export function CalloutBanner({ callout, compact }: { callout: TripCallout; compact?: boolean }) {
  const text = callout.text.trim();
  const lead = callout.lead?.trim() || "";
  const body = noticeSupplement(lead, text);
  return (
    <details className={`callout tone-${callout.tone}`} open={false} onClick={(event) => event.stopPropagation()} onPointerDown={(event) => event.stopPropagation()}>
      <summary>
        <strong>{lead || text ? <KeepTerms text={lead || text} /> : null}</strong>
        {lead && !compact ? <span className="callout-more">{t("read.calloutMore")}</span> : null}
      </summary>
      {body ? <p><KeepTerms text={body} /></p> : null}
    </details>
  );
}

export function CalloutList({ callouts }: { callouts?: TripCallout[] }) {
  if (!callouts?.length) return null;
  return (
    <div className="callout-list">
      {callouts.map((item, index) => (
        <CalloutBanner key={`${item.lead || item.text}-${index}`} callout={item} />
      ))}
    </div>
  );
}


export function DayNotice({
  callouts,
  children,
}: {
  callouts?: TripCallout[];
  children?: ReactNode;
}) {
  const notes = callouts?.filter((item) => item.text.trim() || item.lead?.trim()) || [];
  if (!notes.length && !children) return null;
  if (!notes.length) return <div className="reading day-brief">{children}</div>;
  const first = notes[0]?.lead || notes[0]?.text || "";
  return (
    <details className="day-notice" onClick={(event) => event.stopPropagation()} onPointerDown={(event) => event.stopPropagation()}>
      <summary>
        <span className="day-notice-kicker">{t("read.notice")}</span>
        {first ? <strong><KeepTerms text={first} /></strong> : null}
      </summary>
      {notes.map((item, index) => {
        const lead = item.lead?.trim() || "";
        const body = noticeSupplement(index === 0 ? lead : "", index === 0 ? item.text : item.text || lead);
        if (index === 0) {
          return body ? (
            <p key={`${lead}-${index}`}>
              <KeepTerms text={body} />
            </p>
          ) : null;
        }
        const laterBody = noticeSupplement(lead, item.text);
        if (!lead && !laterBody) return null;
        return (
          <p key={`${lead || item.text}-${index}`}>
            {lead ? <><strong><KeepTerms text={lead} /></strong>{laterBody ? " " : ""}</> : null}
            {laterBody ? <KeepTerms text={laterBody} /> : null}
          </p>
        );
      })}
      {children ? <div className="reading day-brief">{children}</div> : null}
    </details>
  );
}
